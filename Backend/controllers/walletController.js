const mongoose = require("mongoose");
const LedgerEntry = require("../models/LedgerEntry");
const Admin = require("../models/Admin");
const Invoice = require("../models/Invoice");
const Expense = require("../models/Expense");
const Payment = require("../models/Payment");
const ExpensePayout = require("../models/ExpensePayout");
const { invoiceScope, isScoped, ledgerScope } = require("../utils/billingScope");
const { errorDetail } = require("../utils/errors");
const { loadOwnLedger } = require("./expenseWalletController");
const { ownScope } = require("./expenseController");

const isSuper = (req) => req.admin?.role === "super";

// Same filters as the company ledger, applied to rows already in memory
const matches = ({ type, refType, from, to }) => (e) => {
  if ((type === "credit" || type === "debit") && e.type !== type) return false;
  if (refType && refType !== "all" && e.refType !== refType) return false;
  if (from && new Date(e.date) < new Date(from)) return false;
  if (to && new Date(e.date) > new Date(`${to}T23:59:59.999Z`)) return false;
  return true;
};

const totalsOf = (rows) => {
  const credit = round2(rows.filter((e) => e.type === "credit").reduce((t, e) => t + e.amount, 0));
  const debit = round2(rows.filter((e) => e.type === "debit").reduce((t, e) => t + e.amount, 0));
  return { credit, debit };
};

const fail = (res, message, error, code = 500) =>
  res.status(code).json({ success: false, message, error: errorDetail(error) });

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const sumByType = async (match = {}) => {
  const rows = await LedgerEntry.aggregate([
    { $match: match },
    { $group: { _id: "$type", amount: { $sum: "$amount" } } },
  ]);
  const credit = rows.find((r) => r._id === "credit")?.amount || 0;
  const debit = rows.find((r) => r._id === "debit")?.amount || 0;
  return { credit: round2(credit), debit: round2(debit) };
};

// GET /wallet — balance + ledger with running balance (newest first)
// Admin/team never see the company wallet: only their own expense wallet
// (payouts to them in, their own approved expenses out).
const getLedger = async (req, res) => {
  try {
    const { type, refType, from, to } = req.query;
    // ?person=<user id>: the super admin looks at one user's own expense wallet
    const person = isSuper(req) ? req.query.person : undefined;
    if (person) {
      const user = mongoose.isValidObjectId(person) && (await Admin.findById(person, "role").lean());
      if (!user || user.role === "super") {
        return res.status(404).json({ success: false, message: "User not found" });
      }
    }
    if (!isSuper(req) || person) {
      const rows = await loadOwnLedger(person || req.admin.id);
      const totals = totalsOf(rows);
      return res.json({
        success: true,
        own: true,
        balance: round2(totals.credit - totals.debit),
        totalCredit: totals.credit,
        totalDebit: totals.debit,
        entries: rows.filter(matches(req.query)).reverse().slice(0, 500),
      });
    }
    const filter = {};
    if (type === "credit" || type === "debit") filter.type = type;
    if (refType && refType !== "all") filter.refType = refType;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    // Running balance is always computed over every entry the viewer may see,
    // so filtered views still show the true wallet balance after each entry.
    const scope = await ledgerScope(req);
    const all = await LedgerEntry.find(scope)
      .sort({ date: 1, _id: 1 })
      .lean();
    let running = 0;
    const withBalance = new Map();
    all.forEach((e) => {
      running += e.type === "credit" ? e.amount : -e.amount;
      withBalance.set(String(e._id), round2(running));
    });

    const matchIds = filter && Object.keys(filter).length
      ? new Set(
          (await LedgerEntry.find({ ...filter, ...scope }, "_id").lean()).map((e) =>
            String(e._id),
          ),
        )
      : null;

    const entries = all
      .filter((e) => !matchIds || matchIds.has(String(e._id)))
      .map((e) => ({ ...e, balanceAfter: withBalance.get(String(e._id)) }))
      .reverse()
      .slice(0, 500);
    // Invoice payments show their transaction number (UTR / reference) from the payment
    const paymentIds = entries.filter((e) => e.refType === "payment").map((e) => e.refId);
    if (paymentIds.length) {
      const refs = new Map(
        (await Payment.find({ _id: { $in: paymentIds } }, "reference").lean()).map((p) => [String(p._id), p.reference]),
      );
      entries.forEach((e) => {
        if (e.refType === "payment") e.reference = refs.get(String(e.refId)) || "";
      });
    }

    const totals = await sumByType(scope);
    return res.json({
      success: true,
      balance: round2(totals.credit - totals.debit),
      totalCredit: totals.credit,
      totalDebit: totals.debit,
      entries,
    });
  } catch (error) {
    return fail(res, "Failed to fetch ledger", error);
  }
};

// POST /wallet — manual credit/debit (top-up, owner draw, adjustment)
const addManualEntry = async (req, res) => {
  try {
    const { type, amount, description, category, date } = req.body;
    if (!["credit", "debit"].includes(type)) {
      return res
        .status(400)
        .json({ success: false, message: "Type must be credit or debit" });
    }
    if (!(Number(amount) > 0) || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Description and a positive amount are required",
      });
    }
    const entry = await LedgerEntry.create({
      type,
      amount: Number(amount),
      description,
      category: category || "manual",
      refType: "manual",
      date,
    });
    return res.status(201).json({ success: true, entry });
  } catch (error) {
    return fail(res, "Failed to add ledger entry", error);
  }
};

// DELETE /wallet/:id — only manual entries; payments/expenses are managed at source
const deleteManualEntry = async (req, res) => {
  try {
    const entry = await LedgerEntry.findById(req.params.id);
    if (!entry) {
      return res
        .status(404)
        .json({ success: false, message: "Entry not found" });
    }
    // A payout to someone's expense wallet goes with its wallet entry, so their wallet drops it too
    if (entry.refType === "payout") {
      await ExpensePayout.deleteOne({ _id: entry.refId });
      await entry.deleteOne();
      return res.json({ success: true, message: "Payout removed" });
    }
    if (entry.refType !== "manual") {
      return res.status(400).json({
        success: false,
        message: `Remove this from ${entry.refType}s instead`,
      });
    }
    await entry.deleteOne();
    return res.json({ success: true, message: "Entry deleted" });
  } catch (error) {
    return fail(res, "Failed to delete entry", error);
  }
};

// Chart lengths the dashboard offers (?months=); anything else falls back to 6
const SUMMARY_MONTHS = [3, 6, 12, 24];

// GET /finance/summary?months=6 — dashboard numbers + monthly income/expense series
const getFinanceSummary = async (req, res) => {
  try {
    const now = new Date();
    const span = SUMMARY_MONTHS.includes(Number(req.query.months)) ? Number(req.query.months) : 6;
    const rangeStart = new Date(now.getFullYear(), now.getMonth() - (span - 1), 1);
    // Invoice figures follow the viewer's bills (super admin: everyone's)
    const scope = await invoiceScope(req);
    const paymentMatch = { paidAt: { $gte: rangeStart } };
    if (isScoped(scope)) paymentMatch.invoice = { $in: await Invoice.distinct("_id", scope) };

    // Expenses as on the Expenses page: admin/team see their own, not the company's
    const spent = { ...ownScope(req), ...Expense.APPROVED };

    const [wallet, invoiceAgg, expenseAgg, paymentSeries, expenseSeries] =
      await Promise.all([
        isSuper(req) ? sumByType(await ledgerScope(req)) : loadOwnLedger(req.admin.id).then(totalsOf),
        Invoice.aggregate([
          { $match: { ...scope, status: { $nin: ["draft", "cancelled"] } } },
          {
            $group: {
              _id: null,
              invoiced: { $sum: "$total" },
              paid: { $sum: "$amountPaid" },
              count: { $sum: 1 },
            },
          },
        ]),
        Expense.aggregate([
          { $match: spent },
          { $group: { _id: null, amount: { $sum: "$amount" } } },
        ]),
        Payment.aggregate([
          { $match: paymentMatch },
          {
            $group: {
              _id: { y: { $year: "$paidAt" }, m: { $month: "$paidAt" } },
              amount: { $sum: "$amount" },
            },
          },
        ]),
        Expense.aggregate([
          { $match: { spentAt: { $gte: rangeStart }, ...spent } },
          {
            $group: {
              _id: { y: { $year: "$spentAt" }, m: { $month: "$spentAt" } },
              amount: { $sum: "$amount" },
            },
          },
        ]),
      ]);

    const overdue = await Invoice.aggregate([
      {
        $match: {
          ...scope,
          status: { $in: ["sent", "partial", "overdue"] },
          dueDate: { $lt: now },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          amount: { $sum: { $subtract: ["$total", "$amountPaid"] } },
        },
      },
    ]);

    const nextDueDoc = await Invoice.findOne({
      ...scope,
      status: { $nin: ["draft", "cancelled"] },
      $expr: { $gt: ["$total", "$amountPaid"] },
    })
      .sort({ dueDate: 1 })
      .populate("client", "name");

    const invoiced = invoiceAgg[0]?.invoiced || 0;
    const paid = invoiceAgg[0]?.paid || 0;

    const months = [];
    for (let i = span - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const find = (series) =>
        series.find(
          (s) => s._id.y === d.getFullYear() && s._id.m === d.getMonth() + 1,
        )?.amount || 0;
      months.push({
        // over a year the same month repeats, so add the year ("Jan 25")
        month: d.toLocaleString("en-US", span > 12 || d.getFullYear() !== now.getFullYear()
          ? { month: "short", year: "2-digit" }
          : { month: "short" }),
        income: round2(find(paymentSeries)),
        expense: round2(find(expenseSeries)),
      });
    }

    return res.json({
      success: true,
      balance: round2(wallet.credit - wallet.debit),
      own: !isSuper(req),
      invoiced: round2(invoiced),
      paid: round2(paid),
      outstanding: round2(Math.max(invoiced - paid, 0)),
      invoiceCount: invoiceAgg[0]?.count || 0,
      nextDue: nextDueDoc
        ? {
            invoiceId: nextDueDoc._id,
            number: nextDueDoc.number,
            client: nextDueDoc.client?.name || "",
            dueDate: nextDueDoc.dueDate,
            amount: round2(nextDueDoc.total - nextDueDoc.amountPaid),
            overdue: nextDueDoc.dueDate < now,
          }
        : null,
      overdueCount: overdue[0]?.count || 0,
      overdueAmount: round2(overdue[0]?.amount || 0),
      totalExpenses: round2(expenseAgg[0]?.amount || 0),
      months,
    });
  } catch (error) {
    return fail(res, "Failed to fetch finance summary", error);
  }
};

module.exports = {
  getLedger,
  addManualEntry,
  deleteManualEntry,
  getFinanceSummary,
};

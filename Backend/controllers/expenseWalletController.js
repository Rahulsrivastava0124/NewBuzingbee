const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Expense = require("../models/Expense");
const ExpensePayout = require("../models/ExpensePayout");
const Client = require("../models/Client");
const Payment = require("../models/Payment");
const LedgerEntry = require("../models/LedgerEntry");
const { errorDetail } = require("../utils/errors");

// Each admin/team member has an expense wallet:
//   paid    = what the super admin has paid them (advances + reimbursements)
//   spent   = their own expenses the super admin approved
//   balance = paid - spent  (positive: advance in hand, negative: the company owes them)

const fail = (res, message, error, code = 500) =>
  res.status(code).json({ success: false, message, error: errorDetail(error) });

const bad = (res, message, code = 400) => res.status(code).json({ success: false, message });

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const walletSummary = (spent = 0, paid = 0) => ({
  spent: round2(spent),
  paid: round2(paid),
  balance: round2(paid - spent),
});

const ledgerForPayout = (payout, name) => ({
  type: "debit",
  amount: payout.amount,
  description: `Expense wallet payout to ${name}`,
  category: "payout",
  refType: "payout",
  refId: payout._id,
  date: payout.paidAt,
});

const sumBy = (Model, field, match = {}) =>
  Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, amount: { $sum: "$amount" } } }]);

// A telecaller has no expense wallet, unless there is money in it from before they became one
const hasWallet = (admin, ...amounts) => !Admin.isTelecaller(admin) || amounts.some(Boolean);

// GET /finance/expense-wallets (super) — every other office user's wallet
const getExpenseWallets = async (_req, res) => {
  try {
    const [admins, spent, paid, added] = await Promise.all([
      Admin.find({ role: { $ne: "super" } }, "username email role telecaller.enabled").lean(),
      sumBy(Expense, "spentBy", { spentBy: { $ne: null }, ...Expense.APPROVED }),
      sumBy(ExpensePayout, "to"),
      // every approved expense they entered, whichever wallet paid it
      sumBy(Expense, "createdBy", { createdBy: { $ne: null }, ...Expense.APPROVED }),
    ]);
    const amountFor = (rows, id) => rows.find((r) => String(r._id) === String(id))?.amount || 0;
    const kept = admins.filter((a) => hasWallet(a, ...[spent, paid, added].map((rows) => amountFor(rows, a._id))));
    const wallets = kept.map((a) => ({
      adminId: a._id,
      username: a.username,
      ...walletSummary(amountFor(spent, a._id), amountFor(paid, a._id)),
      expenses: round2(amountFor(added, a._id)),
    }));
    return res.json({ success: true, wallets });
  } catch (error) {
    return fail(res, "Failed to load expense wallets", error);
  }
};

// GET /finance/expense-wallets/me — the signed-in user's wallet and payouts
const getMyExpenseWallet = async (req, res) => {
  try {
    const me = new mongoose.Types.ObjectId(String(req.admin.id));
    const [spent, paid, company, payouts] = await Promise.all([
      sumBy(Expense, "spentBy", { spentBy: me, ...Expense.APPROVED }),
      sumBy(ExpensePayout, "to", { to: me }),
      // approved expenses they logged that the company wallet paid (not in their wallet)
      sumBy(Expense, "createdBy", { createdBy: me, spentBy: null, ...Expense.APPROVED }),
      ExpensePayout.find({ to: me }).sort({ paidAt: -1 }).limit(50),
    ]);
    return res.json({
      success: true,
      ...walletSummary(spent[0]?.amount, paid[0]?.amount),
      companyPaid: round2(company[0]?.amount || 0),
      payouts,
    });
  } catch (error) {
    return fail(res, "Failed to load your expense wallet", error);
  }
};

// A person's own wallet as ledger rows: payouts to them and payments from their
// personal clients are money in, their own approved expenses money out.
// Oldest first, each with the balance after it.
const ownLedgerRows = (payouts, expenses, clientPayments = []) => {
  const rows = [
    ...payouts.map((p) => ({
      _id: p._id,
      type: "credit",
      amount: p.amount,
      description: p.note ? `Paid to wallet (${p.note})` : "Paid to wallet",
      category: "payout",
      refType: "payout",
      refId: p._id,
      date: p.paidAt,
    })),
    ...clientPayments.map((p) => ({
      _id: p._id,
      type: "credit",
      amount: p.amount,
      description: `Payment for ${p.invoice?.number || "invoice"} from ${p.client?.name || "client"}`,
      category: "invoice-payment",
      refType: "payment",
      refId: p._id,
      reference: p.reference || "",
      date: p.paidAt,
    })),
    ...expenses.map((x) => ({
      _id: x._id,
      type: "debit",
      amount: x.amount,
      description: x.vendor ? `${x.title} (${x.vendor})` : x.title,
      category: x.category,
      refType: "expense",
      refId: x._id,
      date: x.spentAt,
    })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date) || String(a._id).localeCompare(String(b._id)));
  let running = 0;
  return rows.map((r) => {
    running += r.type === "credit" ? r.amount : -r.amount;
    return { ...r, balanceAfter: round2(running) };
  });
};

// Loads the signed-in person's own wallet rows
const loadOwnLedger = async (adminId) => {
  const me = new mongoose.Types.ObjectId(String(adminId));
  // a personal client pays the admin who manages them, so it lands in their wallet
  const personal = await Client.find({ personal: true, managedBy: me }, "_id").lean();
  const [payouts, expenses, clientPayments] = await Promise.all([
    ExpensePayout.find({ to: me }).lean(),
    Expense.find({ spentBy: me, ...Expense.APPROVED }, "title vendor category amount spentAt").lean(),
    personal.length
      ? Payment.find({ client: { $in: personal.map((c) => c._id) } }, "amount paidAt invoice client reference")
          .populate("invoice", "number")
          .populate("client", "name")
          .lean()
      : [],
  ]);
  return ownLedgerRows(payouts, expenses, clientPayments);
};

// POST /finance/expense-wallets/:id/pay (super) — pay into someone's wallet
const payExpenseWallet = async (req, res) => {
  try {
    const { amount, method, paidAt, note } = req.body || {};
    if (!(Number(amount) > 0)) {
      return bad(res, "Amount must be positive");
    }
    if (!mongoose.isValidObjectId(req.params.id)) return bad(res, "User not found", 404);
    const target = await Admin.findById(req.params.id, "username role");
    if (!target) return bad(res, "User not found", 404);
    if (target.role === "super") return bad(res, "The super admin has no expense wallet");

    const payout = await ExpensePayout.create({
      to: target._id,
      amount: round2(amount),
      method,
      paidAt: paidAt || Date.now(),
      note,
      paidBy: req.admin.id,
    });
    await LedgerEntry.create(ledgerForPayout(payout, target.username));
    return res.status(201).json({ success: true, payout });
  } catch (error) {
    return fail(res, "Failed to record payment", error);
  }
};

module.exports = {
  getExpenseWallets,
  getMyExpenseWallet,
  payExpenseWallet,
  hasWallet,
  walletSummary,
  ledgerForPayout,
  ownLedgerRows,
  loadOwnLedger,
};

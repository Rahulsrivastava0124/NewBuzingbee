// Telecaller salary: the month's numbers and the salary slip.
// Net = salary − (leave days beyond the free leaves × one day's salary) + incentive,
// where incentive = incentive % × the deal value of the leads they won that month.
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Payslip = require("../models/Payslip");
const CallRecord = require("../models/CallRecord");

const IST_MS = 5.5 * 3600000;

// "2026-12" -> that calendar month in India time; default: this month
const monthRange = (month, now = new Date()) => {
  const m = /^(\d{4})-(\d{2})$/.exec(String(month || ""));
  const ist = new Date(now.getTime() + IST_MS);
  const y = m ? Number(m[1]) : ist.getUTCFullYear();
  const mo = m ? Number(m[2]) - 1 : ist.getUTCMonth();
  const from = new Date(Date.UTC(y, mo, 1) - IST_MS);
  const to = new Date(Date.UTC(y, mo + 1, 1) - IST_MS);
  const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  return { month: `${y}-${String(mo + 1).padStart(2, "0")}`, from, to, days };
};

// India-time "YYYY-MM" of a date
const monthOf = (date) => new Date(new Date(date).getTime() + IST_MS).toISOString().slice(0, 7);

// First month they can be paid for: the joining month (or when the account was made)
const firstMonth = (user) => monthOf(user.telecaller?.joinedOn || user.createdAt || Date.now());
const beforeJoining = (user, month) => month < firstMonth(user);

// The month's calls and leads for the slip
const workStats = async (adminId, from, to) => {
  const [c] = await CallRecord.aggregate([
    { $match: { admin: adminId, startedAt: { $gte: from, $lt: to } } },
    {
      $group: {
        _id: null,
        calls: { $sum: 1 },
        connected: { $sum: { $cond: [{ $eq: ["$result", "connected"] }, 1, 0] } },
        talkSec: { $sum: { $cond: [{ $eq: ["$result", "connected"] }, "$durationSec", 0] } },
        leads: { $addToSet: "$lead" },
      },
    },
  ]);
  const [newLeads, lost, open] = await Promise.all([
    Lead.countDocuments({ owner: adminId, createdAt: { $gte: from, $lt: to } }),
    Lead.countDocuments({ owner: adminId, dealStatus: "lost", updatedAt: { $gte: from, $lt: to } }),
    Lead.countDocuments({ owner: adminId, dealStatus: "open" }),
  ]);
  const connected = c?.connected || 0;
  return {
    calls: c?.calls || 0,
    connected,
    talkSec: c?.talkSec || 0,
    avgSec: connected ? Math.round(c.talkSec / connected) : 0,
    leadsCalled: (c?.leads || []).filter(Boolean).length,
    newLeads,
    lost,
    open,
  };
};

// "2026-12-13" falls on one of the telecaller's weekly days off
const isWeekOff = (tc, date) => (tc?.weekOffs || []).includes(new Date(`${date}T00:00:00Z`).getUTCDay());

const incentiveOf = (wonValue, pct) => Math.round((wonValue * (pct || 0)) / 100);

// Pure: the slip's numbers from the setup, the month's leaves and its won leads
const computePay = ({ salary = 0, incentivePct = 0, paidLeaves = 0 }, days, leaves, won) => {
  const leaveDays = leaves.reduce((sum, l) => sum + (l.half ? 0.5 : 1), 0);
  const unpaidLeaves = Math.max(0, leaveDays - paidLeaves);
  const leaveDeduction = Math.min(salary, Math.round((salary / days) * unpaidLeaves));
  const wonValue = won.reduce((sum, l) => sum + (l.value || 0), 0);
  const incentive = incentiveOf(wonValue, incentivePct);
  return {
    salary,
    daysInMonth: days,
    leaveDays,
    paidLeaves,
    unpaidLeaves,
    leaveDeduction,
    incentivePct,
    wonValue,
    incentive,
    net: salary - leaveDeduction + incentive,
  };
};

// Leads the user won in the range (older won leads have no wonAt: their last update)
const wonLeads = async (adminIds, from, to) => {
  const leads = await Lead.find({
    owner: { $in: adminIds },
    dealStatus: "won",
    $or: [{ wonAt: { $gte: from, $lt: to } }, { wonAt: null, updatedAt: { $gte: from, $lt: to } }],
  })
    .select("owner leadId businessName budget.amount")
    .lean();
  return leads.map((l) => ({
    id: String(l._id),
    owner: String(l.owner),
    leadId: l.leadId,
    businessName: l.businessName,
    value: l.budget?.amount || 0,
  }));
};

// Leaves that count for pay: approved (older ones have no status)
const monthLeaves = (adminIds, month) =>
  Leave.find({ admin: { $in: adminIds }, date: { $regex: `^${month}-` }, status: { $nin: ["pending", "rejected"] } })
    .sort({ date: 1 })
    .lean();

// The salary slip, made when the salary is paid (paidAt), with the month's numbers
const generatePayslip = async (user, month, { paidAt = new Date() } = {}) => {
  const r = monthRange(month);
  const [leaves, won, stats] = await Promise.all([
    monthLeaves([user._id], r.month),
    wonLeads([user._id], r.from, r.to),
    workStats(user._id, r.from, r.to),
  ]);
  const pay = computePay(user.telecaller || {}, r.days, leaves, won);
  return Payslip.findOneAndUpdate(
    { admin: user._id, month: r.month },
    {
      $set: {
        ...pay,
        converted: won.map(({ leadId, businessName, value }) => ({ leadId, businessName, value })),
        leaves: leaves.map(({ date, half, reason }) => ({ date, half, reason })),
        stats: { ...stats, won: won.length },
        paidAt,
        auto: false,
        generatedAt: new Date(),
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
};

// The month before this one, in India time ("2026-11" during December 2026)
const previousMonth = (now = new Date()) => {
  const ist = new Date(now.getTime() + IST_MS);
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() - 1, 1));
  return { month: d.toISOString().slice(0, 7), today: ist.getUTCDate() };
};

module.exports = {
  isWeekOff,
  monthRange,
  incentiveOf,
  computePay,
  wonLeads,
  monthLeaves,
  generatePayslip,
  firstMonth,
  beforeJoining,
  workStats,
  previousMonth,
};

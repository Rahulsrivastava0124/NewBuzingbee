// The signed-in field-app user's own numbers and HR details: today's stats,
// their telecaller profile (salary, leaves, salary slips) and leave requests.
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Payslip = require("../models/Payslip");
const Settings = require("../models/Settings");
const { companyKey } = require("../utils/tenant");
const { ok, created, bad, notFound, fail } = require("../utils/respond");
const { monthRange, computePay, wonLeads, monthLeaves, incentiveOf, isWeekOff } = require("../services/payslips");

const IST_MS = 5.5 * 3600000;
const DAY_MS = 86400000;

// Start of today in India, and of the 7 days before it
const dayStart = (now = new Date()) => {
  const ist = new Date(now.getTime() + IST_MS);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_MS);
};
const istDate = (d) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);

const talk = async (admin, from, to) => {
  const [r] = await CallRecord.aggregate([
    { $match: { admin, startedAt: { $gte: from, $lt: to } } },
    {
      $group: {
        _id: null,
        calls: { $sum: 1 },
        connected: { $sum: { $cond: [{ $eq: ["$result", "connected"] }, 1, 0] } },
        sec: { $sum: "$durationSec" },
      },
    },
  ]);
  return r || { calls: 0, connected: 0, sec: 0 };
};

// Minutes by direction and how many calls went unanswered, for the gauge
const split = async (admin, from, to) => {
  const rows = await CallRecord.aggregate([
    { $match: { admin, startedAt: { $gte: from, $lt: to } } },
    {
      $group: {
        _id: "$direction",
        sec: { $sum: "$durationSec" },
        calls: { $sum: 1 },
        unanswered: { $sum: { $cond: [{ $eq: ["$result", "connected"] }, 0, 1] } },
      },
    },
  ]);
  const of = (d) => rows.find((r) => r._id === d) || { sec: 0, calls: 0, unanswered: 0 };
  const calls = rows.reduce((n, r) => n + r.calls, 0);
  const unanswered = rows.reduce((n, r) => n + r.unanswered, 0);
  return {
    inboundSec: of("inbound").sec,
    outboundSec: of("outbound").sec,
    calls,
    unanswered,
  };
};

// GET /mobile/me/stats — the Today screen's circles
const myStats = async (req, res) => {
  try {
    const me = new mongoose.Types.ObjectId(String(req.admin.id));
    const today = dayStart();
    const tomorrow = new Date(today.getTime() + DAY_MS);
    const weekAgo = new Date(today.getTime() - 7 * DAY_MS);
    const user = await Admin.findById(me).select("telecaller").lean();
    const tc = user?.telecaller?.enabled ? user.telecaller : null;
    const open = { ...Lead.workedBy(me), dealStatus: "open" };

    const r = monthRange();
    const [periods, now, week, followUpsDue, doneToday, newLeads, wonToday, wonMonth] = await Promise.all([
      Promise.all([split(me, today, tomorrow), split(me, weekAgo, tomorrow), split(me, r.from, r.to)]),
      talk(me, today, tomorrow),
      talk(me, weekAgo, today),
      Lead.countDocuments({ ...open, nextFollowUpAt: { $lt: tomorrow } }),
      Lead.countDocuments({ ...Lead.workedBy(me), lastContactAt: { $gte: today } }),
      Lead.countDocuments({ ...open, contactAttempts: 0 }),
      tc ? wonLeads([me], today, tomorrow) : [],
      tc
        ? (() => {
            const r = monthRange();
            return wonLeads([me], r.from, r.to);
          })()
        : [],
    ]);
    const sum = (list) => list.reduce((s, l) => s + l.value, 0);

    return ok(res, {
      talk: { todaySec: now.sec, avgSec: Math.round(week.sec / 7) },
      periods: { today: periods[0], week: periods[1], month: periods[2] },
      calls: { today: now.calls, connected: now.connected, avg: Math.round((week.calls / 7) * 10) / 10 },
      followUps: { pending: followUpsDue, doneToday },
      newLeads,
      incentive: tc
        ? {
            today: incentiveOf(sum(wonToday), tc.incentivePct),
            month: incentiveOf(sum(wonMonth), tc.incentivePct),
            wonToday: wonToday.length,
            pct: tc.incentivePct,
          }
        : null,
    });
  } catch (error) {
    return fail(res, "Failed to load your stats", error);
  }
};

const leaveView = (l) => ({
  id: String(l._id),
  date: l.date,
  half: l.half,
  reason: l.reason,
  status: l.status || "approved",
});

// GET /mobile/me/profile — emp ID, salary, this month's pay, leaves, slips
const myProfile = async (req, res) => {
  try {
    const user = await Admin.findById(req.admin.id).select("username email phone role telecaller").lean();
    if (!user) return notFound(res, "User");
    const tc = user.telecaller?.enabled ? user.telecaller : null;
    const person = { username: user.username, email: user.email, phone: user.phone, role: user.role };
    if (!tc) return ok(res, { person, telecaller: null });

    const r = monthRange();
    const [leaves, won, recentLeaves, payslips, settings] = await Promise.all([
      monthLeaves([user._id], r.month),
      wonLeads([user._id], r.from, r.to),
      // this month onwards, every status, plus anything still waiting
      Leave.find({ admin: user._id, $or: [{ date: { $gte: `${r.month}-01` } }, { status: "pending" }] })
        .sort({ date: -1 })
        .limit(60)
        .lean(),
      Payslip.find({ admin: user._id }).sort({ month: -1 }).limit(24).lean(),
      Settings.findOne({ key: companyKey("main") }).select("company").lean(),
    ]);
    const c = settings?.company || {};
    return ok(res, {
      person,
      telecaller: {
        empId: tc.empId || "",
        designation: "Telecaller",
        joinedOn: tc.joinedOn || null,
        salary: tc.salary || 0,
        incentivePct: tc.incentivePct || 0,
        paidLeaves: tc.paidLeaves || 0,
        salaryDay: tc.salaryDay || 1,
        weekOffs: tc.weekOffs || [],
      },
      month: { month: r.month, ...computePay(tc, r.days, leaves, won), converted: won.length },
      leaves: recentLeaves.map(leaveView),
      payslips: payslips.map(({ _id, admin: _a, __v: _v, ...p }) => ({ id: String(_id), ...p })),
      company: { name: c.name || req.admin.companyName, address: [c.address, c.city, c.state].filter(Boolean).join(", ") },
    });
  } catch (error) {
    return fail(res, "Failed to load your profile", error);
  }
};

// POST /mobile/me/leaves { date, half, reason } — a leave request, pending until approved
const applyLeave = async (req, res) => {
  try {
    const b = req.body || {};
    const date = String(b.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
      return bad(res, "Choose the leave date");
    }
    if (date < istDate(new Date(Date.now() - 7 * DAY_MS))) return bad(res, "That date is too far back");
    const reason = String(b.reason || "")
      .trim()
      .slice(0, 200);
    if (!reason) return bad(res, "Give a reason for the leave");
    const user = await Admin.findById(req.admin.id).select("telecaller").lean();
    if (isWeekOff(user?.telecaller, date)) return bad(res, "That day is your week off");
    const existing = await Leave.findOne({ admin: req.admin.id, date });
    if (existing && existing.status !== "rejected") return bad(res, "You already have a leave on that day");
    const fields = { half: b.half === true, reason, status: "pending", by: req.admin.id };
    const leave = existing
      ? await Leave.findByIdAndUpdate(existing._id, { $set: fields }, { new: true })
      : await Leave.create({ admin: req.admin.id, date, ...fields });
    return created(res, { leave: leaveView(leave) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "You already have a leave on that day");
    return fail(res, "Failed to apply for leave", error);
  }
};

// DELETE /mobile/me/leaves/:id — withdraw a request that is still pending
const cancelLeave = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "Leave");
    const gone = await Leave.findOneAndDelete({ _id: req.params.id, admin: req.admin.id, status: "pending" });
    if (!gone) return bad(res, "Only a pending request can be withdrawn");
    return ok(res, { id: req.params.id });
  } catch (error) {
    return fail(res, "Failed to withdraw the leave", error);
  }
};

module.exports = { myStats, myProfile, applyLeave, cancelLeave, _internals: { dayStart, istDate } };

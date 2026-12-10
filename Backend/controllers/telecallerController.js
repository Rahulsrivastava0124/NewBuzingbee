// Telecallers: users with a monthly salary, an incentive (% of the deal value
// of the leads they win), free leaves per month, a salary date (when last
// month's slip is made) and one allotted phone + SIM. Super admin and admins
// manage them; admins only for team members (same rule as editing users).
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Device = require("../models/Device");
const CallRecord = require("../models/CallRecord");
const Leave = require("../models/Leave");
const Payslip = require("../models/Payslip");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");
const { forgetAdmin } = require("../middleware/authMiddleware");
const { monthRange, computePay, wonLeads, monthLeaves, generatePayslip } = require("../services/payslips");
const { nextSequence } = require("../models/Counter");
const { isWeekOff } = require("../services/payslips");

// "EMP001", once per person
const ensureEmpId = async (user) => {
  if (!user.telecaller?.empId) user.telecaller.empId = `EMP${String(await nextSequence("empId")).padStart(3, "0")}`;
};

// Managing telecallers (setup, leaves, payslips) is the HR feature switch
const isManager = (req) => Admin.can(req.admin, "hr");
// Super admin: anyone. Others: team members only, never their own pay or leaves
const canManage = (req, user) =>
  req.admin.role === "super" || (user.role === "team" && String(user._id) !== String(req.admin.id));

const callStats = async (ids, from, to) =>
  CallRecord.aggregate([
    { $match: { admin: { $in: ids }, startedAt: { $gte: from, $lt: to } } },
    {
      $group: {
        _id: "$admin",
        total: { $sum: 1 },
        connected: { $sum: { $cond: [{ $eq: ["$result", "connected"] }, 1, 0] } },
      },
    },
  ]);

// One telecaller as the panel shows it, with the month's pay worked out
const view = (u, { device, won, leaves, calls, days }) => {
  const tc = u.telecaller || {};
  const c = calls.find((x) => String(x._id) === String(u._id));
  const mine = won.filter((l) => l.owner === String(u._id));
  const myLeaves = leaves.filter((l) => String(l.admin) === String(u._id));
  return {
    id: String(u._id),
    empId: tc.empId || "",
    username: u.username,
    email: u.email,
    phone: u.phone,
    designation: tc.designation || "",
    joinedOn: tc.joinedOn || null,
    salaryDay: tc.salaryDay || 1,
    paidLeaves: tc.paidLeaves || 0,
    weekOffs: tc.weekOffs || [],
    salary: tc.salary || 0,
    incentivePct: tc.incentivePct || 0,
    appCallsOnly: Boolean(tc.appCallsOnly),
    device: device
      ? { id: String(device._id), name: device.deviceName || device.model, phoneNumbers: device.phoneNumbers || [] }
      : null,
    sim: device?.sims?.find((s) => s.id === tc.simId) || (tc.simId ? { id: tc.simId, label: "SIM", number: "" } : null),
    converted: mine,
    ...computePay(tc, days, myLeaves, mine),
    calls: c?.total || 0,
    connected: c?.connected || 0,
  };
};

// GET /mobile/admin/telecallers?month=YYYY-MM
const listTelecallers = async (req, res) => {
  try {
    if (!isManager(req)) return forbidden(res, "Only admins can see telecallers");
    const r = monthRange(req.query.month);
    const users = await Admin.find({ "telecaller.enabled": true })
      .select("username email phone role telecaller")
      .lean();
    const ids = users.map((u) => u._id);
    const [won, leaves, calls, devices] = await Promise.all([
      wonLeads(ids, r.from, r.to),
      monthLeaves(ids, r.month),
      callStats(ids, r.from, r.to),
      Device.find({ _id: { $in: users.map((u) => u.telecaller.device).filter(Boolean) } })
        .select("model deviceName phoneNumbers sims")
        .lean(),
    ]);
    const telecallers = users.map((u) =>
      view(u, {
        device: devices.find((d) => String(d._id) === String(u.telecaller.device)),
        won,
        leaves,
        calls,
        days: r.days,
      }),
    );
    return ok(res, { month: r.month, telecallers });
  } catch (error) {
    return fail(res, "Failed to fetch telecallers", error);
  }
};

const loadUser = async (req, res) => {
  if (!isManager(req)) return forbidden(res, "Only admins can manage telecallers");
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "User");
  const user = await Admin.findById(req.params.id);
  if (!user) return notFound(res, "User");
  if (!canManage(req, user)) return forbidden(res, "Admins can only manage team members");
  return user;
};

// GET /mobile/admin/telecallers/:id?month=YYYY-MM — the page: setup, the month's
// pay, its leaves and every salary slip
const getTelecaller = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const r = monthRange(req.query.month);
    const [won, leaves, calls, device, payslips] = await Promise.all([
      wonLeads([user._id], r.from, r.to),
      monthLeaves([user._id], r.month),
      callStats([user._id], r.from, r.to),
      user.telecaller?.device ? Device.findById(user.telecaller.device).lean() : null,
      Payslip.find({ admin: user._id }).sort({ month: -1 }).lean(),
    ]);
    return ok(res, {
      month: r.month,
      telecaller: {
        ...view(user.toObject(), { device, won, leaves, calls, days: r.days }),
        enabled: Boolean(user.telecaller?.enabled),
      },
      leaves: (
        await Leave.find({ admin: user._id, date: { $regex: `^${r.month}-` } })
          .sort({ date: 1 })
          .lean()
      ).map((l) => ({
        id: String(l._id),
        date: l.date,
        half: l.half,
        reason: l.reason,
        status: l.status || "approved",
      })),
      pendingLeaves: await Leave.countDocuments({ admin: user._id, status: "pending" }),
      payslips: payslips.map(({ _id, admin: _admin, __v: _v, ...p }) => ({ id: String(_id), ...p })),
    });
  } catch (error) {
    return fail(res, "Failed to fetch telecaller", error);
  }
};

// Name, email and phone of the person (same rules as Users). Error text or null.
const applyPerson = async (user, b) => {
  const username = String(b.username ?? user.username ?? "").trim();
  const email = String(b.email ?? user.email ?? "")
    .trim()
    .toLowerCase();
  const phone = String(b.phone ?? user.phone ?? "").trim();
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return "Username can only contain letters, numbers, and underscore";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address";
  if (email === Admin.SUPER_EMAIL && user.email !== Admin.SUPER_EMAIL) return "That email is reserved";
  const digits = phone.replace(/\D/g, "").length;
  if (phone && !(/^\+?[\d\s-]+$/.test(phone) && digits >= 7 && digits <= 15)) return "Enter a valid phone number";
  const taken = await Admin.exists({ _id: { $ne: user._id }, $or: [{ username }, { email }] });
  if (taken) return "Username or email already exists";
  Object.assign(user, { username, email, phone });
  return null;
};

const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

// Salary, leaves, phone/SIM binding and the app-calls-only rule. Error text or null.
const applyTelecaller = async (user, b) => {
  const salary = Number(b.salary || 0);
  const incentivePct = Number(b.incentivePct || 0);
  const salaryDay = Number(b.salaryDay || 1);
  const paidLeaves = Number(b.paidLeaves || 0);
  if (!inRange(salary, 0, 1e9)) return "Enter a valid salary";
  if (!inRange(incentivePct, 0, 100)) return "Incentive must be between 0 and 100%";
  if (!Number.isInteger(salaryDay) || !inRange(salaryDay, 1, 28)) return "Salary date must be a day from 1 to 28";
  if (!inRange(paidLeaves, 0, 31) || paidLeaves * 2 !== Math.round(paidLeaves * 2)) {
    return "Free leaves must be whole or half days, up to 31";
  }
  const weekOffs = Array.isArray(b.weekOffs) ? b.weekOffs.map(Number) : user.telecaller?.weekOffs || [0];
  if (weekOffs.some((d) => !Number.isInteger(d) || d < 0 || d > 6) || new Set(weekOffs).size > 6) {
    return "Choose the week-off days";
  }
  const joinedOn = b.joinedOn ? new Date(b.joinedOn) : null;
  if (joinedOn && Number.isNaN(joinedOn.getTime())) return "Enter a valid joining date";
  let device = null;
  const simId = String(b.simId || "").trim();
  if (b.device) {
    if (!mongoose.isValidObjectId(b.device)) return "Choose a phone";
    device = await Device.findOne({ _id: b.device, admin: user._id, revokedAt: null }).select("_id sims").lean();
    if (!device) return "That phone isn't signed in to by this user";
    if (simId && !(device.sims || []).some((s) => s.id === simId)) return "That SIM isn't in this phone";
  } else if (simId) {
    return "Choose the phone before the SIM";
  }
  user.telecaller = {
    empId: user.telecaller?.empId || "",
    enabled: true,
    salary,
    incentivePct,
    salaryDay,
    paidLeaves,
    weekOffs: [...new Set(weekOffs)].sort(),
    designation: String(b.designation || "")
      .trim()
      .slice(0, 60),
    joinedOn,
    device: device?._id || null,
    simId,
    appCallsOnly: b.appCallsOnly === true,
  };
  return null;
};

// POST /mobile/admin/telecallers — a new person: a team user with CRM access
// (to sign in to the field app) who is a telecaller. Super admin and admins.
const createTelecaller = async (req, res) => {
  try {
    if (!isManager(req)) return forbidden(res, "Only admins can add telecallers");
    const user = new Admin({ role: "team", showCrm: true, showBills: false });
    const b = req.body || {};
    if (!String(b.username || "").trim() || !String(b.email || "").trim()) {
      return bad(res, "Username and email are required");
    }
    const err = (await applyPerson(user, b)) || (await applyTelecaller(user, { ...b, device: null, simId: "" }));
    if (err) return bad(res, err);
    await ensureEmpId(user);
    await user.save();
    return created(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Username or email already exists");
    return fail(res, "Failed to add telecaller", error);
  }
};

// PUT /mobile/admin/telecallers/:id — edit the person and the telecaller setup;
// also makes an existing user a telecaller.
const setTelecaller = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const b = req.body || {};
    const err = (await applyPerson(user, b)) || (await applyTelecaller(user, b));
    if (err) return bad(res, err);
    await ensureEmpId(user);
    await user.save();
    forgetAdmin(user._id);
    return ok(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Username or email already exists");
    return fail(res, "Failed to save telecaller", error);
  }
};

// DELETE /mobile/admin/telecallers/:id — stays a user (with their leaves and
// slips), no longer a telecaller
const removeTelecaller = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    user.telecaller = { enabled: false, empId: user.telecaller?.empId || "" };
    await user.save();
    return ok(res, { id: String(user._id) });
  } catch (error) {
    return fail(res, "Failed to remove telecaller", error);
  }
};

// POST /mobile/admin/telecallers/:id/leaves { date: "2026-12-09", half, reason }
const addLeave = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const b = req.body || {};
    const date = String(b.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
      return bad(res, "Choose the leave date");
    }
    if (isWeekOff(user.telecaller, date)) return bad(res, "That day is their week off");
    const leave = await Leave.create({
      admin: user._id,
      date,
      half: b.half === true,
      reason: String(b.reason || "")
        .trim()
        .slice(0, 200),
      by: req.admin.id,
    });
    return created(res, { id: String(leave._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "There is already a leave on that day");
    return fail(res, "Failed to add leave", error);
  }
};

// DELETE /mobile/admin/telecallers/:id/leaves/:leaveId
const removeLeave = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    if (!mongoose.isValidObjectId(req.params.leaveId)) return notFound(res, "Leave");
    const gone = await Leave.findOneAndDelete({ _id: req.params.leaveId, admin: user._id });
    if (!gone) return notFound(res, "Leave");
    return ok(res, { id: req.params.leaveId });
  } catch (error) {
    return fail(res, "Failed to remove leave", error);
  }
};

// PATCH /mobile/admin/telecallers/:id/leaves/:leaveId { status: "approved" | "rejected" }
const setLeaveStatus = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const status = req.body?.status;
    if (!["approved", "rejected"].includes(status)) return bad(res, "Approve or reject the leave");
    if (!mongoose.isValidObjectId(req.params.leaveId)) return notFound(res, "Leave");
    const leave = await Leave.findOneAndUpdate(
      { _id: req.params.leaveId, admin: user._id },
      { $set: { status, by: req.admin.id } },
      { new: true },
    );
    if (!leave) return notFound(res, "Leave");
    return ok(res, { id: String(leave._id), status });
  } catch (error) {
    return fail(res, "Failed to update leave", error);
  }
};

// POST /mobile/admin/telecallers/:id/payslips { month } — make or remake the slip
const makePayslip = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    if (!user.telecaller?.enabled) return bad(res, "Not a telecaller");
    if (!/^\d{4}-\d{2}$/.test(String(req.body?.month || ""))) return bad(res, "Choose the month");
    const slip = await generatePayslip(user, req.body.month);
    return ok(res, { id: String(slip._id) });
  } catch (error) {
    return fail(res, "Failed to make salary slip", error);
  }
};

module.exports = {
  listTelecallers,
  getTelecaller,
  createTelecaller,
  setTelecaller,
  removeTelecaller,
  addLeave,
  removeLeave,
  setLeaveStatus,
  makePayslip,
};

// Telecallers: users with a monthly salary, an incentive (% of the deal value
// of the leads they win), free leaves per month, a salary date (when last
// month's slip is made) and one allotted phone + SIM. Super admin and admins
// manage them; admins only for team members (same rule as editing users).
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Device = require("../models/Device");
const CallRecord = require("../models/CallRecord");
const Leave = require("../models/Leave");
const { tell, shortDay } = require("../services/notices");
const Payslip = require("../models/Payslip");
const Lead = require("../models/Lead");
const TelecallerDocument = require("../models/TelecallerDocument");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");
const { forgetAdmin } = require("../middleware/authMiddleware");
const {
  monthRange,
  computePay,
  wonLeads,
  monthLeaves,
  generatePayslip,
  firstMonth,
  beforeJoining,
  previousMonth,
  workStats,
} = require("../services/payslips");
const { nextSequence } = require("../models/Counter");
const Company = require("../models/Company");
const { companyKey, inEither } = require("../utils/tenant");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");
const { isWeekOff } = require("../services/payslips");
const { cleanFilename, sendPrivateFile } = require("../utils/privateFile");

// "EMP001", once per person
const ensureEmpId = async (user) => {
  if (!user.telecaller?.empId) user.telecaller.empId = `EMP${String(await nextSequence(companyKey("empId"))).padStart(3, "0")}`;
};

// Super admin: anyone. Others: team members only, never their own pay or leaves. On a Bee
// Leads role: telecallers only (an HR person must not reach an office login from here).
const canManage = (req, user) =>
  req.admin.role === "super" ||
  (user.role === "team" &&
    String(user._id) !== String(req.admin.id) &&
    (!req.admin.crmOnly || (user.telecaller?.enabled && !user.crmRole)));

// Why the company can't have one more telecaller on its plan, or null
// ponytail: counted, not locked: two added in the same instant could pass the limit by one
const seatsFull = async (req) => {
  const company = await Company.findById(req.admin.companyId).select("telecallers").lean();
  if (company?.telecallers == null) return null;
  const used = await Admin.countDocuments({ "telecaller.enabled": true });
  return used < company.telecallers
    ? null
    : `Your plan has ${company.telecallers} telecallers and all are in use. Ask BuzingBee to add more.`;
};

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
    callingNumber: tc.callingNumber || "",
    joinedOn: tc.joinedOn || null,
    salaryDay: tc.salaryDay || 1,
    paidLeaves: tc.paidLeaves || 0,
    weekOffs: tc.weekOffs || [],
    salary: tc.salary || 0,
    incentivePct: tc.incentivePct || 0,
    appCallsOnly: Boolean(tc.appCallsOnly),
    bindPhone: tc.bindPhone !== false,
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

// What `view` shows only to those who may see salaries
const PAY = ["salary", "incentivePct", "salaryDay", "leaveDeduction", "wonValue", "incentive", "net"];
const withoutPay = (person) => Object.fromEntries(Object.entries(person).filter(([k]) => !PAY.includes(k)));
const seesPay = (req) => Admin.can(req.admin, "salary.read");
// The salary part of the setup stays as it is for someone who may not change it
const keepPay = (req, user, b) => {
  if (Admin.can(req.admin, "salary.update")) return b;
  const { salary, incentivePct, salaryDay, paidLeaves } = user.telecaller || {};
  return { ...b, salary, incentivePct, salaryDay, paidLeaves };
};

// Last month's salary, once their salary date has come and it isn't paid yet:
// { [userId]: { month, net } }. Paying it makes the salary slip.
const payDues = async (users, now = new Date()) => {
  const prev = previousMonth(now);
  const r = monthRange(prev.month);
  const due = users.filter((u) => prev.today >= (u.telecaller?.salaryDay || 1) && !beforeJoining(u, prev.month));
  if (!due.length) return {};
  const ids = due.map((u) => u._id);
  const [paid, won, leaves] = await Promise.all([
    Payslip.find({ admin: { $in: ids }, month: prev.month, paidAt: { $ne: null } }).select("admin").lean(),
    wonLeads(ids, r.from, r.to),
    monthLeaves(ids, prev.month),
  ]);
  const out = {};
  for (const u of due) {
    const id = String(u._id);
    if (paid.some((p) => String(p.admin) === id)) continue;
    const myLeaves = leaves.filter((l) => String(l.admin) === id);
    const pay = computePay(u.telecaller, r.days, myLeaves, won.filter((l) => l.owner === id));
    out[id] = { month: prev.month, net: pay.net };
  }
  return out;
};

// GET /mobile/admin/telecallers?month=YYYY-MM
const listTelecallers = async (req, res) => {
  try {
    const r = monthRange(req.query.month);
    const users = await Admin.find({ "telecaller.enabled": true })
      .select("username email phone role telecaller createdAt")
      .lean();
    const ids = users.map((u) => u._id);
    const [won, leaves, calls, devices, dues] = await Promise.all([
      wonLeads(ids, r.from, r.to),
      monthLeaves(ids, r.month),
      callStats(ids, r.from, r.to),
      Device.find({ _id: { $in: users.map((u) => u.telecaller.device).filter(Boolean) } })
        .select("model deviceName phoneNumbers sims")
        .lean(),
      payDues(users),
    ]);
    const telecallers = users.map((u) => {
      const person = view(u, {
        device: devices.find((d) => String(d._id) === String(u.telecaller.device)),
        won,
        leaves,
        calls,
        days: r.days,
      });
      return seesPay(req) ? { ...person, payDue: dues[String(u._id)] || null } : withoutPay(person);
    });
    return ok(res, { month: r.month, telecallers });
  } catch (error) {
    return fail(res, "Failed to fetch telecallers", error);
  }
};

const loadUser = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "User");
  const user = await Admin.findById(req.params.id);
  if (!user) return notFound(res, "User");
  if (!canManage(req, user)) return forbidden(res, "Admins can only manage team members");
  return user;
};

// Their CRM: the month's calls and leads, every lead of theirs by stage, follow-ups
// due, conversion rate and the leads they converted (newest first)
const crmData = async (userId, r) => {
  const IST_MS = 5.5 * 3600000;
  const endOfToday = new Date(Math.floor((Date.now() + IST_MS) / 864e5 + 1) * 864e5 - IST_MS); // next IST midnight
  const [groups, conversions, followUpsDue, month] = await Promise.all([
    Lead.aggregate([{ $match: { owner: userId } }, { $group: { _id: { stage: "$stage", deal: "$dealStatus" }, n: { $sum: 1 } } }]),
    Lead.find({ owner: userId, dealStatus: "won" })
      .sort({ wonAt: -1, updatedAt: -1 })
      .limit(50)
      .select("leadId businessName budget.amount wonAt updatedAt")
      .lean(),
    Lead.countDocuments({ owner: userId, dealStatus: "open", nextFollowUpAt: { $ne: null, $lt: endOfToday } }),
    workStats(userId, r.from, r.to),
  ]);
  const count = (deal) => groups.filter((g) => g._id.deal === deal).reduce((s, g) => s + g.n, 0);
  const total = groups.reduce((s, g) => s + g.n, 0);
  const won = count("won");
  const stages = {};
  for (const g of groups) stages[g._id.stage] = (stages[g._id.stage] || 0) + g.n;
  return {
    month,
    leads: { total, open: count("open"), won, lost: count("lost"), followUpsDue, stages },
    conversionRate: total ? Math.round((won / total) * 1000) / 10 : 0,
    conversions: conversions.map((l) => ({
      id: String(l._id),
      leadId: l.leadId,
      businessName: l.businessName,
      value: l.budget?.amount || 0,
      wonAt: l.wonAt || l.updatedAt,
    })),
  };
};

// The papers kept for a telecaller, and how many files of each (an Aadhaar has two sides)
const DOC_LIMITS = { aadhaar: 2, other: 10 };
const documentsOf = async (userId) =>
  (await TelecallerDocument.find({ admin: userId }).select("-data").sort({ createdAt: 1 }).lean()).map((d) => ({
    id: String(d._id),
    kind: d.kind,
    filename: d.filename,
    size: d.size,
    uploadedAt: d.createdAt,
  }));

// POST /mobile/admin/telecallers/:id/documents (multipart: file, kind)
const addDocument = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const kind = String(req.body?.kind || "");
    if (!Object.hasOwn(DOC_LIMITS, kind)) return bad(res, "Choose which document this is");
    if ((await TelecallerDocument.countDocuments({ admin: user._id, kind })) >= DOC_LIMITS[kind]) {
      return bad(res, `Up to ${DOC_LIMITS[kind]} files are kept here. Remove one first.`);
    }
    await TelecallerDocument.create({
      admin: user._id,
      kind,
      filename: cleanFilename(req.file.originalname),
      mimetype: req.file.mimetype,
      size: req.file.size,
      data: req.file.buffer,
      uploadedBy: req.admin.id,
    });
    return created(res, { documents: await documentsOf(user._id) });
  } catch (error) {
    return fail(res, "Failed to upload the file", error);
  }
};

// GET /mobile/admin/telecallers/:id/documents/:docId — the file itself
const getDocument = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const { docId } = req.params;
    const doc = mongoose.isValidObjectId(docId) && (await TelecallerDocument.findOne({ _id: docId, admin: user._id }));
    return doc ? sendPrivateFile(res, doc) : notFound(res, "File");
  } catch (error) {
    return fail(res, "Failed to load the file", error);
  }
};

// DELETE /mobile/admin/telecallers/:id/documents/:docId
const removeDocument = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const { docId } = req.params;
    const gone = mongoose.isValidObjectId(docId) && (await TelecallerDocument.deleteOne({ _id: docId, admin: user._id })).deletedCount;
    return gone ? ok(res, { documents: await documentsOf(user._id) }) : notFound(res, "File");
  } catch (error) {
    return fail(res, "Failed to remove the file", error);
  }
};

// GET /mobile/admin/telecallers/:id?month=YYYY-MM — the page: setup, the month's
// pay, its leaves, papers and every salary slip
const getTelecaller = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    const r = monthRange(req.query.month);
    // A slip is made when the salary is paid; unpaid ones are leftovers from before
    await Payslip.deleteMany({ admin: user._id, paidAt: null });
    const [won, leaves, calls, device, payslips] = await Promise.all([
      wonLeads([user._id], r.from, r.to),
      monthLeaves([user._id], r.month),
      callStats([user._id], r.from, r.to),
      user.telecaller?.device ? Device.findById(user.telecaller.device).lean() : null,
      Payslip.find({ admin: user._id }).sort({ month: -1 }).lean(),
    ]);
    const person = view(user.toObject(), { device, won, leaves, calls, days: r.days });
    const [pay, papers, days] = ["salary.read", "papers.read", "leaves.read"].map((p) => Admin.can(req.admin, p));
    return ok(res, {
      month: r.month,
      telecaller: {
        ...(pay ? person : withoutPay(person)),
        enabled: Boolean(user.telecaller?.enabled),
        firstMonth: firstMonth(user),
        payDue: (pay && (await payDues([user]))[String(user._id)]) || null,
      },
      crm: await crmData(user._id, r),
      documents: papers ? await documentsOf(user._id) : [],
      leaves: !days ? [] : (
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
      pendingLeaves: days ? await Leave.countDocuments({ admin: user._id, status: "pending" }) : 0,
      payslips: !pay ? [] : payslips.map(({ _id, admin: _admin, __v: _v, ...p }) => ({ id: String(_id), ...p })),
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
  if (!Admin.validName(username)) return "Name needs letters; numbers, spaces, dots and hyphens are fine too (2 to 60 characters)";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address";
  if (email === Admin.SUPER_EMAIL && user.email !== Admin.SUPER_EMAIL) return "That email is reserved";
  const digits = phone.replace(/\D/g, "").length;
  if (phone && !(/^\+?[\d\s-]+$/.test(phone) && digits >= 7 && digits <= 15)) return "Enter a valid phone number";
  const taken = await Admin.taken({ id: user._id, username, email });
  if (taken) return taken;
  // The app signs in by number alone: two telecallers on one, in any company, locks both out
  const mobile = normalizeIndianMobile(phone);
  if (mobile && (!user.telecaller?.enabled || phone !== user.phone)) {
    const others = await inEither(() => Admin.find({ _id: { $ne: user._id }, "telecaller.enabled": true, phone: { $nin: ["", null] } }).select("phone").lean());
    if (others.some((o) => normalizeIndianMobile(o.phone) === mobile)) return "Another telecaller already uses this number. Give each one their own.";
  }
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
  const callingNumber = String(b.callingNumber ?? user.telecaller?.callingNumber ?? "").trim();
  const callingDigits = callingNumber.replace(/\D/g, "").length;
  if (callingNumber && !(/^\+?[\d\s-]+$/.test(callingNumber) && callingDigits >= 7 && callingDigits <= 15)) {
    return "Enter a valid calling number";
  }
  const joinedOn = b.joinedOn ? new Date(b.joinedOn) : null;
  if (joinedOn && Number.isNaN(joinedOn.getTime())) return "Enter a valid joining date";
  let device = null;
  let simId = String(b.simId || "").trim();
  if (b.device) {
    if (!mongoose.isValidObjectId(b.device)) return "Choose a phone";
    device = await Device.findOne({ _id: b.device, admin: user._id, revokedAt: null }).select("_id sims").lean();
    if (!device) return "That phone isn't signed in to by this user";
    if (simId && !(device.sims || []).some((s) => s.id === simId)) return "That SIM isn't in this phone";
  } else if (simId) {
    return "Choose the phone before the SIM";
  } else if (b.bind !== false && callingNumber && user._id) {
    const phones = await Device.find({ admin: user._id, revokedAt: null }).select("_id sims phoneNumbers").lean();
    const match = Device.matchCallingNumber(phones, callingNumber);
    if (match) {
      device = { _id: match.device };
      simId = match.simId;
    }
  }
  user.telecaller = {
    empId: user.telecaller?.empId || "",
    enabled: true,
    callingNumber,
    salary,
    incentivePct,
    salaryDay,
    paidLeaves,
    weekOffs: [...new Set(weekOffs)].sort(),
    joinedOn,
    bindPhone: b.bind !== false,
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
    const user = new Admin({ role: "team", showCrm: true, showBills: false });
    const b = req.body || {};
    if (!String(b.username || "").trim() || !String(b.email || "").trim()) {
      return bad(res, "Name and email are required");
    }
    const err =
      (await seatsFull(req)) ||
      (await applyPerson(user, b)) ||
      (await applyTelecaller(user, keepPay(req, user, { ...b, device: null, simId: "" })));
    if (err) return bad(res, err);
    await ensureEmpId(user);
    await user.save();
    return created(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Someone with this name or email already exists");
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
    const err =
      (!user.telecaller?.enabled && (await seatsFull(req))) || (await applyPerson(user, b)) || (await applyTelecaller(user, keepPay(req, user, b)));
    if (err) return bad(res, err);
    await ensureEmpId(user);
    await user.save();
    forgetAdmin(user._id);
    return ok(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Someone with this name or email already exists");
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
    forgetAdmin(user._id); // out of the app at once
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
    tell(user._id, { title: `Leave ${status}`, body: `Your leave on ${shortDay(leave.date)}`, data: { type: "leave" } });
    return ok(res, { id: String(leave._id), status });
  } catch (error) {
    return fail(res, "Failed to update leave", error);
  }
};

// POST /mobile/admin/telecallers/:id/pay { month } — pay a finished month's
// salary: makes its salary slip, marked paid now. Once per month.
const paySalary = async (req, res) => {
  try {
    const user = await loadUser(req, res);
    if (!user || res.headersSent) return;
    if (!user.telecaller?.enabled) return bad(res, "Not a telecaller");
    const month = String(req.body?.month || "");
    if (!/^\d{4}-\d{2}$/.test(month)) return bad(res, "Choose the month");
    if (month >= monthRange().month) return bad(res, "That month isn't over yet");
    if (beforeJoining(user, month)) return bad(res, "They hadn't joined yet in that month");
    if (await Payslip.exists({ admin: user._id, month, paidAt: { $ne: null } })) {
      return bad(res, "That month's salary is already paid");
    }
    const slip = await generatePayslip(user, month);
    return ok(res, { id: String(slip._id), net: slip.net });
  } catch (error) {
    return fail(res, "Failed to pay salary", error);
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
  paySalary,
  addDocument,
  getDocument,
  removeDocument,
};

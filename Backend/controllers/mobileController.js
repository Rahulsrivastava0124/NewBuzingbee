const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const Device = require("../models/Device");
const CallRecord = require("../models/CallRecord");
const Recording = require("../models/Recording");
const CallTask = require("../models/CallTask");
const Admin = require("../models/Admin");
const { forgetAdmin } = require("../middleware/authMiddleware");
const { tell } = require("../services/notices");
const dialLine = require("../services/dialLine");
const { nextLeadId } = require("../models/Counter");
const { getLeadOptions } = require("../services/leadOptions");
const { welcomeLead } = require("../services/whatsappSend");
const { pageByIdDesc } = require("../utils/paginate");
const { escapeRegex } = require("../utils/validate");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");
const {
  presignUpload,
  confirmUpload,
  getSignedReadUrl,
} = require("../services/storageService");

// Whose calls and recordings: "Everyone's calls". The app's own lists show everyone's
// leads only to those who have both; a lead opened by id goes by Lead.visibleTo.
const leadScope = (req) => (Admin.seesEveryone(req.admin) ? {} : Lead.workedBy(req.admin.id));
const callScope = (req) => (Admin.can(req.admin, "calls.read") ? {} : { admin: req.admin.id });

const last10 = (phone) => String(phone || "").replace(/\D/g, "").slice(-10);

const deviceIdOf = (req) => String(req.headers["x-bb-device-id"] || "").trim();

// The device this request comes from (by the X-BB-Device-Id header), scoped to
// the signed-in admin. Null if unknown.
const currentDevice = (req) => {
  const deviceId = deviceIdOf(req);
  if (!deviceId) return Promise.resolve(null);
  return Device.findOne({ admin: req.admin.id, deviceId });
};

// ---- Devices ---------------------------------------------------------------

const registerDevice = async (req, res) => {
  try {
    const { deviceId, hardwareId, model, osVersion, appVersion, fcmToken, mdmEnrolled, signedIn } = req.body || {};
    const id = String(deviceId || "").trim();
    if (!id) return bad(res, "deviceId is required");
    const hw = String(hardwareId || "").trim().slice(0, 64);

    const now = new Date();
    const set = {
      model: model || "",
      osVersion: osVersion || "",
      appVersion: appVersion || "",
      fcmToken: fcmToken || "",
      mdmEnrolled: Boolean(mdmEnrolled),
      lastSeenAt: now,
    };
    // The app sends signedIn right after an OTP sign-in (not on every start).
    if (signedIn === true) set.lastLoginAt = now;
    if (hw) set.hardwareId = hw;

    // A reinstall gets a new deviceId but the phone keeps its Android ID: take
    // over that phone's row (its consent, calls and revoked state) instead of
    // adding the same phone again.
    const known = await Device.exists({ admin: req.admin.id, deviceId: id });
    if (!known && hw) {
      const same = await Device.findOne({ admin: req.admin.id, hardwareId: hw }).sort({ lastSeenAt: -1 });
      if (same) {
        same.deviceId = id;
        same.set(set);
        await same.save();
      }
    }
    const device = await Device.findOneAndUpdate(
      { admin: req.admin.id, deviceId: id },
      { $set: set },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    if (device.revokedAt) return forbidden(res, "Device revoked");
    return ok(res, { device: { id: String(device._id), revoked: false, hasConsent: Boolean(device.consentRecordingAt) } });
  } catch (error) {
    return fail(res, "Failed to register device", error);
  }
};

const setConsent = async (req, res) => {
  try {
    if (req.body?.accepted !== true) return bad(res, "Consent must be explicitly accepted");
    const deviceId = deviceIdOf(req);
    if (!deviceId) return bad(res, "Missing X-BB-Device-Id header");

    const device = await Device.findOneAndUpdate(
      { admin: req.admin.id, deviceId },
      { $set: { consentRecordingAt: new Date() } },
      { new: true },
    );
    if (!device) return notFound(res, "Device");
    return ok(res, { consentRecordingAt: device.consentRecordingAt });
  } catch (error) {
    return fail(res, "Failed to record consent", error);
  }
};

// ---- Device health ---------------------------------------------------------

const OFFLINE_AFTER_MS = 2 * 60 * 60 * 1000; // capture syncs every 15 min
const RECORDING_STALE_MS = 6 * 60 * 60 * 1000; // calls synced, no recording since

const count = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const when = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const flag = (v) => v === true;

// The phone's last location fix from a heartbeat, or null when missing or junk
// (the device then keeps its previous location).
const parseLocation = (v, now = new Date()) => {
  if (!v || typeof v !== "object") return null;
  const lat = Number(v.lat);
  const lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  const acc = Number(v.accuracyM);
  const at = when(v.at);
  return {
    lat,
    lng,
    accuracyM: Number.isFinite(acc) && acc >= 0 ? Math.round(acc) : null,
    at: at && at <= now ? at : now, // phone clocks drift; never store a future fix
    place: typeof v.place === "string" ? v.place.trim().slice(0, 120) : "",
  };
};

// The phone's capture service posts this after every sync pass.
// A telecaller who isn't bound to a phone yet gets this one, with the SIM whose
// number is their calling number. Never moves an existing binding.
const bindCallingSim = async (adminId, device) => {
  const me = await Admin.findById(adminId).select("telecaller");
  const tc = me?.telecaller;
  if (!tc?.enabled || tc.bindPhone === false || tc.device || !tc.callingNumber) return;
  const match = Device.matchCallingNumber([device], tc.callingNumber);
  if (!match) return;
  tc.device = match.device;
  tc.simId = match.simId;
  await me.save();
};

const deviceHeartbeat = async (req, res) => {
  try {
    const device = await currentDevice(req);
    if (!device) return notFound(res, "Device");
    // 403 tells the phone to stop capturing (see SyncManager).
    if (device.revokedAt) return forbidden(res, "Device revoked");

    const b = req.body || {};
    const p = b.permissions || {};
    device.lastHeartbeatAt = new Date();
    device.lastSeenAt = device.lastHeartbeatAt;
    if (typeof b.appVersion === "string") device.appVersion = b.appVersion.slice(0, 40);
    if (typeof b.deviceName === "string" && b.deviceName.trim()) device.deviceName = b.deviceName.trim().slice(0, 60);
    if (Array.isArray(b.phoneNumbers)) {
      device.phoneNumbers = [...new Set(b.phoneNumbers.map((n) => String(n || "").trim().slice(0, 20)).filter(Boolean))].slice(0, 4);
    }
    if (Array.isArray(b.sims)) {
      device.sims = b.sims
        .slice(0, 4)
        .map((x) => ({
          id: String(x?.id || "").trim().slice(0, 64),
          label: String(x?.label || "").trim().slice(0, 40),
          number: String(x?.number || "").trim().slice(0, 20),
        }))
        .filter((x) => x.id);
    }
    const loc = parseLocation(b.location, device.lastHeartbeatAt);
    if (loc) device.location = loc;
    device.health = {
      lastSyncOk: flag(b.lastSyncOk),
      pending: count(b.pending),
      uploaded: count(b.uploaded),
      quarantined: count(b.quarantined),
      lastCallAt: when(b.lastCallAt),
      lastRecordingAt: when(b.lastRecordingAt),
      permissions: {
        callLog: flag(p.callLog),
        audio: flag(p.audio),
        callPhone: flag(p.callPhone),
        notifications: flag(p.notifications),
        location: flag(p.location),
        backgroundLocation: flag(p.backgroundLocation),
        microphone: flag(p.microphone),
      },
      recorderConfigured: flag(b.recorderConfigured),
      inAppRecorder: flag(b.inAppRecorder),
      batteryExempt: flag(b.batteryExempt),
    };
    await device.save();
    await bindCallingSim(req.admin.id, device);
    return ok(res, { revoked: false });
  } catch (error) {
    return fail(res, "Failed to record heartbeat", error);
  }
};

// One phone's state for the manager's Devices page: "revoked" | "never"
// (no heartbeat yet) | "offline" | "attention" (with reasons) | "ok".
// A reason is "What is wrong. How to fix it": lists show only the first sentence.
const deviceStatus = (d, now = Date.now()) => {
  if (d.revokedAt) return { status: "revoked", issues: [] };
  if (!d.lastHeartbeatAt) return { status: "never", issues: ["Hasn't reported yet"] };
  if (now - new Date(d.lastHeartbeatAt).getTime() > OFFLINE_AFTER_MS) {
    return { status: "offline", issues: ["Nothing from this phone for over 2 hours. Open the app on it and check its internet"] };
  }
  const h = d.health || {};
  const perms = h.permissions || {};
  const issues = [];
  if (!perms.callLog) issues.push("Call log permission is off. Allow it in the phone's Settings, Apps, BuzingBee, Permissions");
  // Audio files are only read for the phone's own recorder, not when BuzingBee records
  if (!perms.audio && !h.inAppRecorder) issues.push("Audio files permission is off. Allow it in the phone's Settings, Apps, BuzingBee, Permissions");
  if (!perms.location) issues.push("Location is off. Allow it in the phone's Settings, Apps, BuzingBee, Permissions");
  else if (!perms.backgroundLocation) issues.push("Location works only while the app is open. Choose \"Allow all the time\" in the phone's Settings, Apps, BuzingBee, Permissions, Location");
  if (!d.consentRecordingAt) issues.push("Recording consent not given. Open the app and accept it");
  // Recorded either by BuzingBee itself or by the phone's own recorder
  const recording = h.inAppRecorder || h.recorderConfigured;
  if (!recording) issues.push("Call recording is off. Open Sync status in the app and follow the steps there");
  if (!h.batteryExempt) issues.push("Battery saver is on. It can stop the app: set Battery to Unrestricted in the phone's Settings, Apps, BuzingBee");
  if (!h.lastSyncOk) issues.push("Last sync failed. Check the internet, then tap Sync now in the app");
  if (h.quarantined > 0) issues.push(`${h.quarantined} recording upload(s) failed`);
  if (d.lastRejectedAt && now - new Date(d.lastRejectedAt).getTime() < 7 * 86400000) {
    issues.push(`${d.rejectedCalls} call(s) rejected: other phone/SIM or not placed from the app`);
  }
  const lastCall = h.lastCallAt ? new Date(h.lastCallAt).getTime() : 0;
  const lastRec = h.lastRecordingAt ? new Date(h.lastRecordingAt).getTime() : 0;
  // calls from before this phone joined the CRM were never going to be recorded
  const joined = d.consentRecordingAt ? new Date(d.consentRecordingAt).getTime() : 0;
  if (recording && lastCall > joined && lastCall - Math.max(lastRec, joined) > RECORDING_STALE_MS) issues.push("Calls are coming in but not recorded");
  return { status: issues.length ? "attention" : "ok", issues };
};

// Managers: every registered phone with its owner and health status.
const listDevices = async (req, res) => {
  try {
    const devices = await Device.find({}).populate("admin", "username phone").sort({ lastSeenAt: -1 }).lean();
    const now = Date.now();
    return ok(res, {
      devices: devices.map((d) => ({
        id: String(d._id),
        owner: d.admin ? { id: String(d.admin._id), username: d.admin.username } : null,
        model: d.model,
        deviceName: d.deviceName || "",
        phoneNumbers: d.phoneNumbers || [],
        sims: d.sims || [],
        osVersion: d.osVersion,
        appVersion: d.appVersion,
        lastSeenAt: d.lastSeenAt,
        lastHeartbeatAt: d.lastHeartbeatAt,
        lastLoginAt: d.lastLoginAt || null,
        location: d.location || null,
        consentRecordingAt: d.consentRecordingAt,
        revokedAt: d.revokedAt,
        health: d.health || null,
        ...deviceStatus(d, now),
      })),
    });
  } catch (error) {
    return fail(res, "Failed to fetch devices", error);
  }
};

// Managers: revoke (stop capture on that phone) or restore a device.
const setDeviceRevoked = (revoked) => async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "Device");
    const device = await Device.findByIdAndUpdate(
      req.params.id,
      { $set: { revokedAt: revoked ? new Date() : null } },
      { new: true },
    );
    if (!device) return notFound(res, "Device");
    // The phone may be lost: its person's sign-ins end too, so the token on it reads nothing
    if (revoked) {
      await Admin.updateOne({ _id: device.admin }, { $set: { passwordChangedAt: new Date(Math.floor(Date.now() / 1000) * 1000) } });
      forgetAdmin(device.admin);
    }
    return ok(res, { id: String(device._id), revokedAt: device.revokedAt });
  } catch (error) {
    return fail(res, revoked ? "Failed to revoke device" : "Failed to restore device", error);
  }
};

// Managers: take a phone off the list for good. Its calls and recordings stay. If
// the app is still signed in on it, it registers again as a new phone.
const deleteDevice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id) || !(await Device.exists({ _id: id }))) return notFound(res, "Device");
    // First: a telecaller left allotted to a phone that is gone would have every call refused
    await Admin.updateMany({ "telecaller.device": id }, { $set: { "telecaller.device": null, "telecaller.simId": "" } });
    await Device.deleteOne({ _id: id });
    return ok(res, { id });
  } catch (error) {
    return fail(res, "Failed to delete device", error);
  }
};

// ---- Call tasks ------------------------------------------------------------
// A manager assigns "call this lead" to a CRM user; the field app lists the
// assignee's open tasks. Logging a call outcome for the lead closes them (see
// logOutcome), or the agent can ack "done" directly.

const ACK_STATUSES = ["seen", "done"];

const person = (a) => (a && a._id ? { id: String(a._id), username: a.username } : null);

const taskView = (t) => ({
  id: String(t._id),
  status: t.status,
  note: t.note,
  dueAt: t.dueAt,
  outcome: t.outcome,
  seenAt: t.seenAt,
  doneAt: t.doneAt,
  createdAt: t.createdAt,
  lead:
    t.lead && t.lead._id
      ? {
          id: String(t.lead._id),
          leadId: t.lead.leadId,
          businessName: t.lead.businessName,
          contactPerson: t.lead.contactPerson,
          phone: t.lead.phone,
        }
      : null,
  assignee: person(t.assignee),
  createdBy: person(t.createdBy),
});

const LEAD_FIELDS = "leadId businessName contactPerson phone";

// Agent: my open tasks, soonest due first.
const getMyTasks = async (req, res) => {
  try {
    const tasks = await CallTask.find({ assignee: req.admin.id, status: { $in: CallTask.OPEN } })
      .sort({ dueAt: 1 })
      .limit(50)
      .populate("lead", LEAD_FIELDS)
      .populate("createdBy", "username");
    return ok(res, { tasks: tasks.map(taskView) });
  } catch (error) {
    return fail(res, "Failed to fetch tasks", error);
  }
};

// Agent: { status: "seen" | "done", outcome? } on one of my tasks. Idempotent:
// acking a task that's already closed just returns it.
const ackTask = async (req, res) => {
  try {
    const status = req.body?.status;
    if (!ACK_STATUSES.includes(status)) return bad(res, "status must be seen or done");
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "Task");

    const task = await CallTask.findOne({ _id: req.params.id, assignee: req.admin.id });
    if (!task) return notFound(res, "Task");
    if (CallTask.OPEN.includes(task.status)) {
      if (status === "seen" && task.status === "open") {
        task.status = "seen";
        task.seenAt = new Date();
      } else if (status === "done") {
        task.status = "done";
        task.doneAt = new Date();
        task.outcome = String(req.body?.outcome || "").slice(0, 40);
      }
      await task.save();
    }
    await task.populate("lead", LEAD_FIELDS);
    return ok(res, { task: taskView(task) });
  } catch (error) {
    return fail(res, "Failed to update task", error);
  }
};

// Manager: tasks for one lead (newest first), for the web lead page.
const listLeadTasks = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.query.leadId)) return bad(res, "leadId is required");
    if (!(await Lead.exists({ _id: req.query.leadId, ...Lead.visibleTo(req.admin) }))) return notFound(res, "Lead");
    const tasks = await CallTask.find({ lead: req.query.leadId })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("assignee", "username")
      .populate("createdBy", "username");
    return ok(res, { tasks: tasks.map(taskView) });
  } catch (error) {
    return fail(res, "Failed to fetch tasks", error);
  }
};

// Manager: { leadId, assigneeId?, note?, dueAt? }. Assignee defaults to the
// lead's owner and must be able to use the CRM.
const createTask = async (req, res) => {
  try {
    const { leadId, assigneeId, note, dueAt } = req.body || {};
    if (!mongoose.isValidObjectId(leadId)) return bad(res, "leadId is required");
    const lead = await Lead.findOne({ _id: leadId, ...Lead.visibleTo(req.admin) });
    if (!lead) return notFound(res, "Lead");

    const who = assigneeId || lead.owner;
    if (!who || !mongoose.isValidObjectId(who)) return bad(res, "Pick who should make the call");
    const assignee = await Admin.findById(who);
    if (!assignee || !Admin.canUseCrm(assignee)) return bad(res, "That person can't use the CRM");

    const due = dueAt ? new Date(dueAt) : new Date();
    if (Number.isNaN(due.getTime())) return bad(res, "Invalid due time");

    const task = await CallTask.create({
      lead: lead._id,
      assignee: assignee._id,
      createdBy: req.admin.id,
      note: String(note || "").trim().slice(0, 500),
      dueAt: due,
    });
    tell(assignee._id, {
      title: "Call request",
      body: `Call ${lead.businessName}${task.note ? `: ${task.note}` : ""}`,
      data: { type: "task", leadId: lead._id, taskId: task._id },
    });
    await task.populate([
      { path: "lead", select: LEAD_FIELDS },
      { path: "assignee", select: "username" },
      { path: "createdBy", select: "username" },
    ]);
    return created(res, { task: taskView(task) });
  } catch (error) {
    return fail(res, "Failed to create task", error);
  }
};

// Web "Call" button: the signed-in user's own phone calls the lead by itself, with nothing to
// tap on it (services/dialLine.js). The call is then logged by the app's usual call sync.
const NOT_CALLED = {
  no_phone: "Your phone isn't connected. Check that the BuzingBee app on it is signed in, up to date and online.",
  no_answer: "Your phone didn't respond. Check its internet and try again.",
  busy: "Your phone is already on a call.",
  permission: "Your phone doesn't let BuzingBee make calls. Allow Phone in its Settings, Apps, BuzingBee, Permissions.",
};
const dialOnPhone = async (req, res) => {
  try {
    const { leadId } = req.body || {};
    if (!mongoose.isValidObjectId(leadId)) return bad(res, "leadId is required");
    const lead = await Lead.findOne({ _id: leadId, ...Lead.visibleTo(req.admin) }).select("businessName phone doNotContact");
    if (!lead) return notFound(res, "Lead");
    if (!last10(lead.phone)) return bad(res, "This lead has no phone number");
    if (lead.doNotContact) return bad(res, "This lead is marked do not contact");
    // a telecaller tied to one phone and SIM calls from those only
    const me = await Admin.findById(req.admin.id).select("telecaller");
    const tc = me?.telecaller?.enabled ? me.telecaller : null;
    const said = await dialLine.ring(String(req.admin.id), tc?.device ? String(tc.device) : null, {
      phone: lead.phone,
      simId: tc?.simId || "",
    });
    if (said === "calling") return ok(res, {});
    return res.status(409).json({ success: false, code: said.toUpperCase(), message: NOT_CALLED[said] });
  } catch (error) {
    return fail(res, "Failed to reach your phone", error);
  }
};

// The app's side of it: wait for a number to call...
const nextDial = async (req, res) => {
  try {
    const device = await currentDevice(req);
    if (!device) return notFound(res, "Device");
    if (device.revokedAt) return forbidden(res, "Device revoked");
    const dial = await dialLine.waitForDial(String(device._id), String(req.admin.id), (gone) => res.on("close", gone));
    return res.destroyed ? undefined : ok(res, { dial });
  } catch (error) {
    return fail(res, "Failed to wait for a call", error);
  }
};

// ...and say what it is doing about it. 409 = too late, don't call.
const answerDial = async (req, res) => {
  try {
    const device = await currentDevice(req);
    const said = String(req.body?.said || "");
    if (!["calling", "busy", "permission"].includes(said)) return bad(res, "said is required");
    if (!device || device.revokedAt || !dialLine.answerDial(String(device._id), req.params.id, said)) {
      return res.status(409).json({ success: false, message: "This call is no longer wanted" });
    }
    return ok(res, {});
  } catch (error) {
    return fail(res, "Failed to answer", error);
  }
};

// Manager: cancel an open task.
const cancelTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "Task");
    const task = await CallTask.findOneAndUpdate(
      { _id: req.params.id, status: { $in: CallTask.OPEN } },
      { $set: { status: "cancelled" } },
      { new: true },
    );
    if (!task) return notFound(res, "Open task");
    return ok(res, { id: String(task._id), status: task.status });
  } catch (error) {
    return fail(res, "Failed to cancel task", error);
  }
};

// ---- Leads -----------------------------------------------------------------

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

// ?from=&to= (ISO instants, from <= to, at most 31 days apart): follow-ups in
// that window, e.g. one day the user picked on the app's calendar. Null if absent
// or invalid, so the caller falls back to the other filters.
const MAX_RANGE_MS = 31 * 24 * 60 * 60 * 1000;
const followUpRange = (from, to) => {
  if (!from || !to) return null;
  const a = new Date(from);
  const b = new Date(to);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || a > b) return null;
  if (b - a > MAX_RANGE_MS) return null;
  return { $gte: a, $lte: b };
};

const getLeads = async (req, res) => {
  try {
    const { temperature, stage, followUp, cursor, limit, q, mine } = req.query;
    const filter = { ...leadScope(req) };
    // mine=1: only leads assigned to the signed-in user, for every role
    // (managers otherwise see everyone's leads).
    if (mine === "1") Object.assign(filter, Lead.workedBy(req.admin.id));
    if (temperature) filter.temperature = temperature;
    if (stage) filter.stage = stage;
    const range = followUpRange(req.query.from, req.query.to);
    if (range) filter.nextFollowUpAt = range;
    else if (followUp === "due") filter.nextFollowUpAt = { $ne: null, $lte: endOfToday() };
    const term = String(q || "").trim();
    if (term) {
      const rx = new RegExp(escapeRegex(term), "i");
      filter.$or = [{ businessName: rx }, { contactPerson: rx }, { phone: rx }, { leadId: rx }];
    }

    const { items, nextCursor } = await pageByIdDesc(Lead, filter, {
      cursor,
      limit,
      decorate: (q) => q.slice("activities", -1).populate("owner", "username"),
    });
    return ok(res, { leads: items, nextCursor });
  } catch (error) {
    return fail(res, "Failed to fetch leads", error);
  }
};

const findLead = (req) =>
  mongoose.isValidObjectId(req.params.id) ? Lead.findOne({ _id: req.params.id, ...Lead.visibleTo(req.admin) }) : null;

const getLead = async (req, res) => {
  try {
    const lead = await findLead(req);
    if (!lead) return notFound(res, "Lead");
    await lead.populate("owner", "username email phone");
    return ok(res, { lead });
  } catch (error) {
    return fail(res, "Failed to fetch lead", error);
  }
};

// Log a call outcome from the app: records the activity (advances the follow-up
// cadence) and optionally moves the stage / follow-up date; links a CallRecord.
const logOutcome = async (req, res) => {
  try {
    const lead = await findLead(req);
    if (!lead) return notFound(res, "Lead");

    const { outcome, note, stage, nextFollowUpAt, callRecordId } = req.body || {};
    const activityNote = [outcome, note].filter(Boolean).join(" — ");
    // The call log synced first and already logged this call: the agent's word replaces it
    const autoCall = recentAutoCall(lead, req.admin.id);
    if (autoCall) Object.assign(autoCall, { note: activityNote || autoCall.note, auto: false });
    else lead.logActivity({ type: "call", note: activityNote, by: req.admin.id, byName: req.admin.username });

    if (stage) lead.stage = String(stage);
    if (nextFollowUpAt !== undefined) lead.nextFollowUpAt = nextFollowUpAt || null;
    await lead.save();

    // Calling the lead completes any task I had to call them.
    await CallTask.updateMany(
      { lead: lead._id, assignee: req.admin.id, status: { $in: CallTask.OPEN } },
      { $set: { status: "done", doneAt: new Date(), outcome: String(outcome || "").slice(0, 40) } },
    );

    if (callRecordId && mongoose.isValidObjectId(callRecordId)) {
      await CallRecord.updateOne(
        { _id: callRecordId, ...callScope(req) },
        { $set: { lead: lead._id, outcome: CallRecord.OUTCOMES.includes(outcome) ? outcome : "" } },
      );
    }

    await lead.populate("owner", "username");
    return ok(res, { lead });
  } catch (error) {
    return fail(res, "Failed to log outcome", error);
  }
};

// ---- Call-log sync ---------------------------------------------------------

const SYNC_LIMIT = 200;
const AUTO_MERGE_MS = 30 * 60000;

const RESULT_LABEL = {
  connected: "Connected",
  "not-answered": "Not answered",
  missed: "Missed call",
  rejected: "Declined",
  blocked: "Blocked call",
};
// Agent-facing outcome a detected result stands for ("" = leave it to the agent)
const RESULT_OUTCOME = { connected: "connected", "not-answered": "no-answer" };
const fmtDuration = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

// The last activity, if it is a call this agent's call log logged in the last 30 minutes
const recentAutoCall = (lead, by, now = Date.now()) => {
  const last = lead.activities[lead.activities.length - 1];
  return last?.auto && last.type === "call" && String(last.by) === String(by) && now - new Date(last.at) < AUTO_MERGE_MS
    ? last
    : null;
};

// Timeline text for a synced call, e.g. "Connected (outgoing, 2m 14s) · auto".
const callNote = (call) => {
  const way = call.direction === "outbound" ? "outgoing" : "incoming";
  const len = call.result === "connected" ? `, ${fmtDuration(call.durationSec)}` : "";
  return `${RESULT_LABEL[call.result] || "Call"} (${way}${len}) · auto`;
};
// Calls we made or picked up are contacts; missed / declined / blocked incoming
// calls are only noted.
const isContactCall = (call) => call.result === "connected" || call.result === "not-answered";

// True when this agent already logged this call by hand: a call activity of
// theirs between just before it started and 30 minutes after it ended.
const agentLoggedCall = (lead, call, by) => {
  const start = new Date(call.startedAt).getTime();
  const end = start + (Number(call.durationSec) || 0) * 1000;
  return lead.activities.some((a) => {
    if (a.type !== "call" || a.auto || String(a.by) !== String(by)) return false;
    const at = new Date(a.at).getTime();
    return at >= start - 60000 && at <= end + AUTO_MERGE_MS;
  });
};

// Logs a synced call on its lead without the agent doing anything: contacts
// move the follow-up cadence (and new -> contacted). Skipped when the agent
// already logged this call. Returns true if the lead changed.
const autoLogCall = (lead, call, by, byName) => {
  if (agentLoggedCall(lead, call, by)) return false;
  lead.logActivity({
    type: isContactCall(call) ? "call" : "note",
    note: callNote(call),
    at: new Date(call.startedAt),
    by,
    byName,
    auto: true,
    callRecord: call._id || null,
  });
  return true;
};

const getLeadMatcher = async (req) => {
  // Map last-10 -> leadId for the caller's scope (CRM size is small, same
  // approach as the CSV import). Returns (phone) => ObjectId | null.
  const leads = await Lead.find({ ...leadScope(req), phone: { $ne: "" } })
    .select("_id phone")
    .lean();
  const byLast10 = new Map();
  for (const l of leads) {
    const p = last10(l.phone);
    if (p.length === 10 && !byLast10.has(p)) byLast10.set(p, l._id);
  }
  return (phone) => byLast10.get(last10(phone)) || null;
};

// Why a telecaller's call is refused, or null if it is from their allotted
// phone and SIM (or they have none allotted).
const allotmentBlock = (tc, deviceId, row) => {
  if (!tc?.enabled) return null;
  if (tc.device && String(tc.device) !== String(deviceId)) return "not the allotted phone";
  if (tc.device && tc.simId && String(row?.simId || "").trim() !== tc.simId) return "not the allotted SIM";
  if (tc.appCallsOnly && row?.viaApp !== true) return "not placed from the app";
  return null;
};

const syncCallLogs = async (req, res) => {
  try {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || !rows.length) return bad(res, "No call rows to sync");
    if (rows.length > SYNC_LIMIT) return bad(res, `Sync at most ${SYNC_LIMIT} calls at a time`);

    const device = await currentDevice(req);
    if (!device) return bad(res, "Unknown device — register it first");
    if (device.revokedAt) return forbidden(res, "Device revoked");

    const matchLead = await getLeadMatcher(req);
    const me = await Admin.findById(req.admin.id).select("telecaller").lean();
    const results = [];
    let createdCount = 0;
    let rejected = 0;
    let duplicates = 0;
    let matched = 0;

    for (const row of rows) {
      const sourceCallId = String(row?.sourceCallId || "").trim();
      if (!sourceCallId) {
        results.push({ sourceCallId: null, error: "missing sourceCallId" });
        continue;
      }
      const startedAt = new Date(row?.startedAt);
      if (Number.isNaN(startedAt.getTime())) {
        results.push({ sourceCallId, error: "invalid startedAt" });
        continue;
      }

      // Same row from this device, or the same call sent again by this agent from a
      // reinstalled app (new device id): one record either way.
      const existing = await CallRecord.findOne({
        $or: [
          { device: device._id, sourceCallId },
          { admin: req.admin.id, phoneLast10: last10(row?.phone), startedAt },
        ],
      }).select("_id lead");
      if (existing) {
        duplicates += 1;
        results.push({ sourceCallId, callRecordId: String(existing._id), duplicate: true });
        continue;
      }

      // Telecallers: only calls from their allotted phone and SIM (and, if set, placed from the app)
      const blocked = allotmentBlock(me?.telecaller, device._id, row);
      if (blocked) {
        rejected += 1;
        results.push({ sourceCallId, rejected: blocked });
        continue;
      }

      const leadId = matchLead(row?.phone);
      if (leadId) matched += 1;

      const direction = CallRecord.DIRECTIONS.includes(row?.direction) ? row.direction : "outbound";
      const durationSec = Math.max(0, Number(row?.durationSec) || 0);
      const result = CallRecord.callResult({ direction, callType: row?.callType, durationSec });
      const rec = await CallRecord.create({
        admin: req.admin.id,
        device: device._id,
        lead: leadId,
        direction,
        result,
        outcome: RESULT_OUTCOME[result] || "",
        phone: String(row?.phone || "").trim(),
        phoneLast10: last10(row?.phone),
        startedAt,
        durationSec,
        simId: String(row?.simId || "").trim(),
        sourceCallId,
      });
      createdCount += 1;
      results.push({ sourceCallId, callRecordId: String(rec._id), matched: Boolean(leadId) });

      // Update the lead from the call itself. Best effort: a lead that fails
      // validation (old data) must not fail the sync.
      if (leadId) {
        try {
          const lead = await Lead.findById(leadId);
          if (lead && autoLogCall(lead, rec, req.admin.id, req.admin.username)) await lead.save();
        } catch (err) {
          console.warn("auto-log call on lead failed", String(leadId), err.message);
        }
        // Calling the lead completes my open tasks to call them (made before this call)
        if (direction === "outbound") {
          await CallTask.updateMany(
            { lead: leadId, assignee: req.admin.id, status: { $in: CallTask.OPEN }, createdAt: { $lte: startedAt } },
            { $set: { status: "done", doneAt: new Date(), outcome: RESULT_OUTCOME[result] || result } },
          );
        }
      }
    }

    device.lastSeenAt = new Date();
    if (rejected) {
      device.rejectedCalls = (device.rejectedCalls || 0) + rejected;
      device.lastRejectedAt = device.lastSeenAt;
    }
    await device.save();

    return ok(res, {
      created: createdCount,
      rejected,
      duplicates,
      matched,
      unmatched: createdCount - matched,
      results,
    });
  } catch (error) {
    // A concurrent duplicate sync can hit the unique index; treat as benign.
    if (error?.code === 11000) return ok(res, { created: 0, duplicates: rowsLenSafe(req), note: "already synced" });
    return fail(res, "Failed to sync call logs", error);
  }
};
const rowsLenSafe = (req) => (Array.isArray(req.body?.rows) ? req.body.rows.length : 0);

// ---- Recent calls + convert ------------------------------------------------

const getCalls = async (req, res) => {
  try {
    const filter = { ...callScope(req) };
    if (req.query.unmatched === "1") filter.lead = null;
    else if (req.query.leadId && mongoose.isValidObjectId(req.query.leadId)) {
      // with the calls to its number from before it was a lead
      const lead = await Lead.findOne({ _id: req.query.leadId, ...Lead.visibleTo(req.admin) }).select("phone").lean();
      const number = last10(lead?.phone);
      filter.$or = [{ lead: req.query.leadId }, ...(number.length === 10 ? [{ phoneLast10: number }] : [])];
    }
    if (req.query.number !== undefined) filter.phoneLast10 = last10(req.query.number);
    if (req.query.device && mongoose.isValidObjectId(req.query.device)) filter.device = req.query.device;

    const { items, nextCursor } = await pageByIdDesc(CallRecord, filter, {
      cursor: req.query.cursor,
      limit: req.query.limit,
      decorate: (q) => q.populate("lead", "leadId businessName").populate("recording", "_id").populate("admin", "username"),
    });

    const calls = items.map((c) => ({
      id: String(c._id),
      direction: c.direction,
      phone: c.phone,
      startedAt: c.startedAt,
      durationSec: c.durationSec,
      result: c.result || CallRecord.callResult(c), // calls synced before results existed
      outcome: c.outcome,
      by: c.admin?.username || "",
      lead: c.lead ? { id: String(c.lead._id), leadId: c.lead.leadId, businessName: c.lead.businessName } : null,
      recording: c.recording ? { id: String(c.recording._id), ready: true } : null,
    }));
    return ok(res, { calls, nextCursor });
  } catch (error) {
    return fail(res, "Failed to fetch calls", error);
  }
};

// One phone's calls as a line per number: how many, how many connected, and the last one.
// `total` covers every number of the phone, also those past `limit`.
const getDeviceNumbers = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id) || !(await Device.exists({ _id: id }))) return notFound(res, "Device");
    const oid = (v) => new mongoose.Types.ObjectId(String(v)); // aggregate doesn't cast
    const { admin } = callScope(req);
    const limit = Math.min(Math.max(Math.floor(Number(req.query.limit)) || 200, 1), 5000);
    const sum = (key) => ({ $sum: `$${key}` });
    // calls synced before results existed: one that lasted was connected
    const connected = {
      $or: [
        { $eq: ["$result", "connected"] },
        { $and: [{ $eq: [{ $ifNull: ["$result", ""] }, ""] }, { $gt: ["$durationSec", 0] }] },
      ],
    };
    const [{ rows, total }] = await CallRecord.aggregate([
      { $match: { device: oid(id), ...(admin ? { admin: oid(admin) } : {}) } },
      {
        $group: {
          _id: "$phoneLast10",
          lead: { $max: "$lead" },
          calls: { $sum: 1 },
          connected: { $sum: { $cond: [connected, 1, 0] } },
          seconds: { $sum: { $cond: [connected, "$durationSec", 0] } },
          recordings: { $sum: { $cond: [{ $ifNull: ["$recording", false] }, 1, 0] } },
          // the greatest by its first field: the latest call
          last: { $max: { startedAt: "$startedAt", phone: "$phone", direction: "$direction", result: "$result", durationSec: "$durationSec" } },
        },
      },
      {
        $facet: {
          rows: [{ $sort: { "last.startedAt": -1, _id: 1 } }, { $limit: limit }],
          total: [
            {
              $group: {
                _id: null,
                numbers: { $sum: 1 },
                reached: { $sum: { $cond: [{ $gt: ["$connected", 0] }, 1, 0] } },
                calls: sum("calls"),
                connected: sum("connected"),
                seconds: sum("seconds"),
                recordings: sum("recordings"),
              },
            },
          ],
        },
      },
    ]);

    // Whose number it is now, also when it became a lead after the calls
    const leads = new Map();
    let leadOf = () => null;
    if (rows.length && Admin.can(req.admin, "leads.read")) {
      const match = await getLeadMatcher(req);
      leadOf = (r) => match(r._id) || r.lead;
      const found = await Lead.find({ _id: { $in: rows.map(leadOf).filter(Boolean) }, ...Lead.visibleTo(req.admin) })
        .select("leadId businessName")
        .lean();
      for (const l of found) leads.set(String(l._id), { id: String(l._id), leadId: l.leadId, businessName: l.businessName });
    }
    const { numbers = 0, reached = 0, calls = 0, connected: connectedCalls = 0, seconds = 0, recordings = 0 } = total[0] || {};
    return ok(res, {
      total: { numbers, reached, calls, connected: connectedCalls, seconds, recordings },
      numbers: rows.map((r) => ({
        number: r._id,
        phone: r.last.phone,
        calls: r.calls,
        connected: r.connected,
        seconds: r.seconds,
        recordings: r.recordings,
        startedAt: r.last.startedAt,
        direction: r.last.direction,
        result: r.last.result || CallRecord.callResult(r.last),
        lead: leads.get(String(leadOf(r))) || null,
      })),
    });
  } catch (error) {
    return fail(res, "Failed to fetch the phone's calls", error);
  }
};

// Create a lead manually from the app.
const attachCall = async (req, callRecordId, lead) => {
  if (!callRecordId || !mongoose.isValidObjectId(callRecordId)) return;
  await CallRecord.updateOne({ _id: callRecordId, ...callScope(req) }, { $set: { lead: lead._id } });
};

// The app's New lead form. callRecordId: added from that call in Recent calls, so the call goes on it.
const createLead = async (req, res) => {
  try {
    const { businessName, contactPerson, phone, email, source, services, temperature, note, callRecordId } = req.body || {};
    const text = (v, max = 200) => String(v ?? "").trim().slice(0, max);
    // someone without a business is a lead under their own name
    const name = text(businessName) || text(contactPerson);
    if (!name) return bad(res, "Enter a name", { businessName: "Enter the business or the person's name" });
    if (temperature && !["hot", "warm", "cold"].includes(temperature)) return bad(res, "Choose Hot, Warm or Cold");

    const lead = new Lead({
      businessName: name,
      contactPerson: text(contactPerson),
      phone: text(phone, 30),
      email: text(email),
      source: text(source) || (callRecordId ? "call" : "field"),
      services: Array.isArray(services) ? services.map(String) : [],
      ...(temperature ? { temperature } : {}),
      owner: req.admin.id,
      createdBy: req.admin.id,
    });
    const products = new Set((await getLeadOptions()).products.map((p) => p.value));
    if (lead.services.some((v) => !products.has(v))) return bad(res, "Choose services from the list");
    if (text(note)) lead.logActivity({ type: "note", note: text(note, 2000), by: req.admin.id, byName: req.admin.username || "" });
    await lead.validate();
    lead.leadId = await nextLeadId();
    await lead.save();
    await attachCall(req, callRecordId, lead);
    welcomeLead(lead);
    await lead.populate("owner", "username");
    return created(res, { lead });
  } catch (error) {
    return fail(res, "Failed to create lead", error);
  }
};

// Create a lead from an unknown number and back-link the call.
// Phones on app 1.0.3 and older: a lead straight from a call, with its number only
const convertCallToLead = async (req, res) => {
  try {
    const { phone, callRecordId, businessName, contactPerson } = req.body || {};
    const normalizedPhone = String(phone || "").trim();
    if (!normalizedPhone) return bad(res, "phone is required");

    const lead = new Lead({
      businessName: String(businessName || contactPerson || normalizedPhone).trim(),
      contactPerson: String(contactPerson || "").trim(),
      phone: normalizedPhone,
      source: "call",
      owner: req.admin.id,
      createdBy: req.admin.id,
    });
    await lead.validate();
    lead.leadId = await nextLeadId();
    await lead.save();

    await attachCall(req, callRecordId, lead);
    welcomeLead(lead);
    return created(res, { lead });
  } catch (error) {
    return fail(res, "Failed to convert call to lead", error);
  }
};

// ---- Recordings (presigned to R2) ------------------------------------------

const ownsCall = (req, callRecordId) => {
  if (!mongoose.isValidObjectId(callRecordId)) return null;
  return CallRecord.findOne({ _id: callRecordId, ...callScope(req) });
};

const requireConsent = async (req, res) => {
  const device = await currentDevice(req);
  if (!device) {
    bad(res, "Unknown device — register it first");
    return null;
  }
  if (!device.consentRecordingAt) {
    forbidden(res, "Recording consent is required before uploading");
    return null;
  }
  return device;
};

const presignRecording = async (req, res) => {
  try {
    if (!(await requireConsent(req, res))) return undefined;
    const { callRecordId, contentType, bytes } = req.body || {};
    const call = await ownsCall(req, callRecordId);
    if (!call) return notFound(res, "Call");

    const out = await presignUpload({
      kind: "recording",
      scope: req.admin.id,
      ref: String(call._id),
      contentType,
      bytes: Number(bytes) || null,
    });
    return ok(res, { key: out.key, url: out.url, expiresIn: out.expiresIn });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    return fail(res, "Failed to presign recording", error);
  }
};

const confirmRecording = async (req, res) => {
  try {
    if (!(await requireConsent(req, res))) return undefined;
    const { callRecordId, key } = req.body || {};
    const call = await ownsCall(req, callRecordId);
    if (!call) return notFound(res, "Call");

    const head = await confirmUpload({
      kind: "recording",
      scope: req.admin.id,
      ref: String(call._id),
      key,
    });

    const recording = await Recording.findOneAndUpdate(
      { call: call._id },
      {
        $set: {
          admin: req.admin.id,
          r2Key: head.key,
          bytes: head.bytes,
          mimeType: head.mimeType,
          capturedAt: call.startedAt || new Date(),
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    call.recording = recording._id;
    await call.save();
    return ok(res, { recordingId: String(recording._id) });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    return fail(res, "Failed to confirm recording", error);
  }
};

const getRecordingUrl = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res, "Recording");
    const filter = { _id: req.params.id, ...callScope(req) };
    const recording = await Recording.findOne(filter);
    if (!recording) return notFound(res, "Recording");

    const { url, expiresIn } = await getSignedReadUrl(recording.r2Key);
    return ok(res, { url, expiresIn });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    return fail(res, "Failed to get recording url", error);
  }
};

module.exports = {
  registerDevice,
  setConsent,
  deviceHeartbeat,
  listDevices,
  getMyTasks,
  ackTask,
  listLeadTasks,
  createTask,
  cancelTask,
  dialOnPhone,
  nextDial,
  answerDial,
  revokeDevice: setDeviceRevoked(true),
  restoreDevice: setDeviceRevoked(false),
  deleteDevice,
  getLeads,
  getLead,
  createLead,
  logOutcome,
  syncCallLogs,
  getCalls,
  getDeviceNumbers,
  convertCallToLead,
  presignRecording,
  confirmRecording,
  getRecordingUrl,
  // exported for tests
  _internals: {
    leadScope, callScope, last10, deviceStatus, followUpRange, parseLocation,
    autoLogCall, recentAutoCall, agentLoggedCall, callNote, isContactCall, allotmentBlock,
  },
};

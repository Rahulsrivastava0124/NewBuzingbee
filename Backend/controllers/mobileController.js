const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const Device = require("../models/Device");
const CallRecord = require("../models/CallRecord");
const Recording = require("../models/Recording");
const { nextSequence } = require("../models/Counter");
const { pageByIdDesc } = require("../utils/paginate");
const { escapeRegex } = require("../utils/validate");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");
const {
  presignUpload,
  confirmUpload,
  getSignedReadUrl,
} = require("../services/storageService");

// Managers (super/admin) see everyone; team members see only their own.
const isManager = (req) => req.admin.role === "super" || req.admin.role === "admin";
const leadScope = (req) => (isManager(req) ? {} : { owner: req.admin.id });
const callScope = (req) => (isManager(req) ? {} : { admin: req.admin.id });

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
    const { deviceId, model, osVersion, appVersion, fcmToken, mdmEnrolled } = req.body || {};
    if (!String(deviceId || "").trim()) return bad(res, "deviceId is required");

    const device = await Device.findOneAndUpdate(
      { admin: req.admin.id, deviceId: String(deviceId).trim() },
      {
        $set: {
          model: model || "",
          osVersion: osVersion || "",
          appVersion: appVersion || "",
          fcmToken: fcmToken || "",
          mdmEnrolled: Boolean(mdmEnrolled),
          lastSeenAt: new Date(),
        },
      },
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

// ---- Leads -----------------------------------------------------------------

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

const getLeads = async (req, res) => {
  try {
    const { temperature, stage, followUp, cursor, limit, q, mine } = req.query;
    const filter = { ...leadScope(req) };
    // mine=1: only leads assigned to the signed-in user, for every role
    // (managers otherwise see everyone's leads).
    if (mine === "1") filter.owner = req.admin.id;
    if (temperature) filter.temperature = temperature;
    if (stage) filter.stage = stage;
    if (followUp === "due") filter.nextFollowUpAt = { $ne: null, $lte: endOfToday() };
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

const findScopedLead = (req, id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  return Lead.findOne({ _id: id, ...leadScope(req) });
};

const getLead = async (req, res) => {
  try {
    const lead = await findScopedLead(req, req.params.id);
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
    const lead = await findScopedLead(req, req.params.id);
    if (!lead) return notFound(res, "Lead");

    const { outcome, note, stage, nextFollowUpAt, callRecordId } = req.body || {};
    const activityNote = [outcome, note].filter(Boolean).join(" — ");
    lead.logActivity({ type: "call", note: activityNote, by: req.admin.id, byName: req.admin.username });

    if (stage) lead.stage = String(stage);
    if (nextFollowUpAt !== undefined) lead.nextFollowUpAt = nextFollowUpAt || null;
    await lead.save();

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

const syncCallLogs = async (req, res) => {
  try {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || !rows.length) return bad(res, "No call rows to sync");
    if (rows.length > SYNC_LIMIT) return bad(res, `Sync at most ${SYNC_LIMIT} calls at a time`);

    const device = await currentDevice(req);
    if (!device) return bad(res, "Unknown device — register it first");
    if (device.revokedAt) return forbidden(res, "Device revoked");

    const matchLead = await getLeadMatcher(req);
    const results = [];
    let createdCount = 0;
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

      const existing = await CallRecord.findOne({ device: device._id, sourceCallId }).select("_id lead");
      if (existing) {
        duplicates += 1;
        results.push({ sourceCallId, callRecordId: String(existing._id), duplicate: true });
        continue;
      }

      const leadId = matchLead(row?.phone);
      if (leadId) matched += 1;

      const rec = await CallRecord.create({
        admin: req.admin.id,
        device: device._id,
        lead: leadId,
        direction: CallRecord.DIRECTIONS.includes(row?.direction) ? row.direction : "outbound",
        phone: String(row?.phone || "").trim(),
        phoneLast10: last10(row?.phone),
        startedAt,
        durationSec: Math.max(0, Number(row?.durationSec) || 0),
        simId: String(row?.simId || "").trim(),
        sourceCallId,
      });
      createdCount += 1;
      results.push({ sourceCallId, callRecordId: String(rec._id), matched: Boolean(leadId) });
    }

    device.lastSeenAt = new Date();
    await device.save();

    return ok(res, {
      created: createdCount,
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
    else if (req.query.leadId && mongoose.isValidObjectId(req.query.leadId)) filter.lead = req.query.leadId;

    const { items, nextCursor } = await pageByIdDesc(CallRecord, filter, {
      cursor: req.query.cursor,
      limit: req.query.limit,
      decorate: (q) => q.populate("lead", "leadId businessName").populate("recording", "_id"),
    });

    const calls = items.map((c) => ({
      id: String(c._id),
      direction: c.direction,
      phone: c.phone,
      startedAt: c.startedAt,
      durationSec: c.durationSec,
      outcome: c.outcome,
      lead: c.lead ? { id: String(c.lead._id), leadId: c.lead.leadId, businessName: c.lead.businessName } : null,
      recording: c.recording ? { id: String(c.recording._id), ready: true } : null,
    }));
    return ok(res, { calls, nextCursor });
  } catch (error) {
    return fail(res, "Failed to fetch calls", error);
  }
};

// Create a lead manually from the app.
const createLead = async (req, res) => {
  try {
    const { businessName, contactPerson, phone, email, source } = req.body || {};
    if (!String(businessName || "").trim()) return bad(res, "Business name is required", { businessName: "Required" });

    const lead = new Lead({
      businessName: String(businessName).trim(),
      contactPerson: String(contactPerson || "").trim(),
      phone: String(phone || "").trim(),
      email: String(email || "").trim(),
      source: String(source || "field").trim(),
      owner: req.admin.id,
      createdBy: req.admin.id,
    });
    await lead.validate();
    lead.leadId = `BB${String(await nextSequence("lead")).padStart(3, "0")}`;
    await lead.save();
    await lead.populate("owner", "username");
    return created(res, { lead });
  } catch (error) {
    return fail(res, "Failed to create lead", error);
  }
};

// Create a lead from an unknown number and back-link the call.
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
    lead.leadId = `BB${String(await nextSequence("lead")).padStart(3, "0")}`;
    await lead.save();

    if (callRecordId && mongoose.isValidObjectId(callRecordId)) {
      await CallRecord.updateOne(
        { _id: callRecordId, ...callScope(req) },
        { $set: { lead: lead._id } },
      );
    }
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

    const head = await confirmUpload({ kind: "recording", key });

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
    const filter = { _id: req.params.id, ...(isManager(req) ? {} : { admin: req.admin.id }) };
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
  getLeads,
  getLead,
  createLead,
  logOutcome,
  syncCallLogs,
  getCalls,
  convertCallToLead,
  presignRecording,
  confirmRecording,
  getRecordingUrl,
  // exported for tests
  _internals: { isManager, leadScope, callScope, last10 },
};

// Run: node controllers/mobile.check.js  (no database needed)
// Covers the mobile API's pure logic: the shared response/paginate helpers, the
// presign guards in storageService, the scope rules, and that every route
// handler exists. Anything needing MongoDB or R2 is out of scope here.
const assert = require("assert");
const mongoose = require("mongoose");

const { fail, bad, notFound } = require("../utils/respond");
const { encodeCursor, decodeCursor, clampLimit, pageByIdDesc } = require("../utils/paginate");
const storage = require("../services/storageService");
const mobile = require("../controllers/mobileController");

const fakeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};

// No salary slip for a month before they joined (India time)
{
  const { firstMonth, beforeJoining } = require("../services/payslips");
  const joined = { telecaller: { joinedOn: new Date("2026-11-30T20:00:00Z") }, createdAt: new Date("2025-01-01") }; // 1 Dec, 01:30 IST
  assert.strictEqual(firstMonth(joined), "2026-12");
  assert.strictEqual(beforeJoining(joined, "2026-11"), true);
  assert.strictEqual(beforeJoining(joined, "2026-12"), false);
  assert.strictEqual(firstMonth({ telecaller: {}, createdAt: new Date("2026-10-05") }), "2026-10");
}

// Calling number -> the phone and SIM it binds to (any number format)
{
  const Device = require("../models/Device");
  const phones = [
    { _id: "p1", sims: [{ id: "s1", number: "" }], phoneNumbers: [] },
    { _id: "p2", sims: [{ id: "a", number: "+91 70000 11111" }, { id: "b", number: "919153283031" }], phoneNumbers: [] },
    { _id: "p3", sims: [], phoneNumbers: ["8888899999"] },
  ];
  assert.deepStrictEqual(Device.matchCallingNumber(phones, "09153283031"), { device: "p2", simId: "b" });
  assert.deepStrictEqual(Device.matchCallingNumber(phones, "+91 88888 99999"), { device: "p3", simId: "" });
  assert.strictEqual(Device.matchCallingNumber(phones, "9000000000"), null);
  assert.strictEqual(Device.matchCallingNumber(phones, ""), null);
}

(async () => {
  // ---- respond.fail: Mongoose ValidationError -> 400 + per-field map ----
  {
    const res = fakeRes();
    const err = { name: "ValidationError", errors: { phone: { message: "Bad phone" }, email: { message: "Bad email" } } };
    fail(res, "fallback", err);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.message, "Bad phone", "top message is the first field error");
    assert.deepStrictEqual(res.body.fields, { phone: "Bad phone", email: "Bad email" });
    assert.strictEqual(res.body.success, false);
  }
  {
    const res = fakeRes();
    fail(res, "server fault", new Error("boom"));
    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.message, "server fault");
  }
  { const res = fakeRes(); bad(res, "x", { a: "b" }); assert.strictEqual(res.statusCode, 400); assert.deepStrictEqual(res.body.fields, { a: "b" }); }
  { const res = fakeRes(); notFound(res, "Lead"); assert.strictEqual(res.statusCode, 404); assert.strictEqual(res.body.message, "Lead not found"); }

  // ---- paginate: cursor roundtrip, limit clamp, page shape ----
  {
    const id = new mongoose.Types.ObjectId().toString();
    assert.strictEqual(decodeCursor(encodeCursor(id)), id);
    assert.strictEqual(decodeCursor("not-base64-objectid"), null);
    assert.strictEqual(clampLimit(undefined), 50);
    assert.strictEqual(clampLimit(5), 5);
    assert.strictEqual(clampLimit(9999), 100);
    assert.strictEqual(clampLimit(-3), 50);
  }
  {
    // Fake chainable Mongoose query that resolves to a fixed row set.
    const makeModel = (rows) => {
      const q = {};
      q.sort = () => q;
      q.limit = () => q;
      q.populate = () => q;
      q.slice = () => q;
      q.select = () => q;
      q.then = (resolve) => resolve(rows);
      return { find: () => q, _rows: rows };
    };
    const rows = Array.from({ length: 6 }, () => ({ _id: new mongoose.Types.ObjectId() }));
    const full = await pageByIdDesc(makeModel(rows), {}, { limit: 5 });
    assert.strictEqual(full.items.length, 5, "caps at limit");
    assert.ok(full.nextCursor, "more pages -> cursor");
    const few = await pageByIdDesc(makeModel(rows.slice(0, 3)), {}, { limit: 5 });
    assert.strictEqual(few.items.length, 3);
    assert.strictEqual(few.nextCursor, null, "last page -> null cursor");
  }

  // ---- storageService presign guards (no network; all reject before R2) ----
  await assert.rejects(() => storage.presignUpload({ kind: "nope", contentType: "audio/mpeg" }), /Unknown upload kind/);
  await assert.rejects(() => storage.presignUpload({ kind: "recording", contentType: "image/png" }), /must be one of/);
  await assert.rejects(
    () => storage.presignUpload({ kind: "recording", contentType: "audio/mpeg", bytes: 99 * 1024 * 1024 }),
    /exceeds/,
  );
  await assert.rejects(() => storage.confirmUpload({ kind: "recording", key: "blogs/x.mp3" }), /does not match kind/);
  // someone else's recording key cannot be attached to your own call
  await assert.rejects(
    () => storage.confirmUpload({ kind: "recording", scope: "me", ref: "myCall", key: "recordings/victim/theirCall.m4a" }),
    /does not match this upload/,
  );
  await assert.rejects(
    () => storage.confirmUpload({ kind: "recording", scope: "me", ref: "myCall", key: "recordings/me/otherCall.m4a" }),
    /does not match this upload/,
  );
  // the key presign issued for this caller and call passes the key check (then 503: no R2 here)
  await assert.rejects(
    () => storage.confirmUpload({ kind: "recording", scope: "me", ref: "myCall", key: "recordings/me/myCall.m4a" }),
    (e) => e.status === 503,
  );
  // A valid request with no R2 configured must fail cleanly as 503, not crash.
  await assert.rejects(
    () => storage.presignUpload({ kind: "recording", scope: "a", ref: "b", contentType: "audio/mpeg", bytes: 1000 }),
    (e) => e.status === 503,
    "unconfigured R2 -> 503",
  );

  // ---- scope rules ----
  const { isManager, leadScope, callScope, last10 } = mobile._internals;
  assert.strictEqual(isManager({ admin: { role: "super" } }), true);
  assert.strictEqual(isManager({ admin: { role: "admin" } }), true);
  assert.strictEqual(isManager({ admin: { role: "team" } }), false);
  assert.deepStrictEqual(leadScope({ admin: { role: "admin" } }), {});
  assert.deepStrictEqual(leadScope({ admin: { role: "team", id: "A1" } }), { owner: "A1" });
  assert.deepStrictEqual(callScope({ admin: { role: "team", id: "A1" } }), { admin: "A1" });
  assert.strictEqual(last10("+91 73608-79787"), "7360879787");
  assert.strictEqual(last10("98765"), "98765");

  // ---- deviceStatus: revoked / never / offline / attention / ok ----
  {
    const { deviceStatus } = mobile._internals;
    const now = Date.parse("2026-12-06T12:00:00Z");
    const fresh = new Date(now - 10 * 60 * 1000);
    const healthy = {
      lastHeartbeatAt: fresh,
      consentRecordingAt: fresh,
      health: {
        lastSyncOk: true, quarantined: 0, recorderConfigured: true, batteryExempt: true,
        permissions: { callLog: true, audio: true, location: true, backgroundLocation: true },
        lastCallAt: fresh, lastRecordingAt: fresh,
      },
    };
    assert.deepStrictEqual(deviceStatus(healthy, now), { status: "ok", issues: [] });
    assert.strictEqual(deviceStatus({ ...healthy, revokedAt: fresh }, now).status, "revoked");
    assert.strictEqual(deviceStatus({ ...healthy, lastHeartbeatAt: null }, now).status, "never");
    assert.strictEqual(
      deviceStatus({ ...healthy, lastHeartbeatAt: new Date(now - 3 * 60 * 60 * 1000) }, now).status,
      "offline",
      "no heartbeat for 3h is offline",
    );
    const noPerm = deviceStatus({ ...healthy, health: { ...healthy.health, permissions: { callLog: false, audio: true } } }, now);
    assert.strictEqual(noPerm.status, "attention");
    assert.ok(noPerm.issues.includes("Call log permission off"));
    const notRecording = deviceStatus(
      { ...healthy, health: { ...healthy.health, lastRecordingAt: new Date(now - 24 * 60 * 60 * 1000) } },
      now,
    );
    assert.ok(notRecording.issues.includes("Calls syncing but not being recorded"));
    const failed = deviceStatus({ ...healthy, health: { ...healthy.health, quarantined: 2 } }, now);
    assert.ok(failed.issues.includes("2 recording upload(s) failed"));
    const perms = healthy.health.permissions;
    const noLoc = deviceStatus({ ...healthy, health: { ...healthy.health, permissions: { ...perms, location: false } } }, now);
    assert.ok(noLoc.issues.includes("Location permission off"));
    const fgOnly = deviceStatus(
      { ...healthy, health: { ...healthy.health, permissions: { ...perms, backgroundLocation: false } } },
      now,
    );
    assert.deepStrictEqual(fgOnly.issues, ["Location only while the app is open"]);

    // recording: the phone's recorder or BuzingBee's own; either one is enough
    const RECORDING_OFF = "Call recording off (turn on BuzingBee call recording in the app)";
    const neither = deviceStatus({ ...healthy, health: { ...healthy.health, recorderConfigured: false } }, now);
    assert.ok(neither.issues.includes(RECORDING_OFF));
    const inApp = deviceStatus(
      {
        ...healthy,
        health: { ...healthy.health, recorderConfigured: false, inAppRecorder: true, permissions: { ...perms, audio: false } },
      },
      now,
    );
    assert.deepStrictEqual(inApp.issues, [], "in-app recording: no recorder or audio-files warning");
  }

  // ---- duplicateGroups: one user's reinstalled phone, newest row kept ----
  {
    const { duplicateGroups } = require("../utils/mergeDuplicateDevices");
    const t = (h) => new Date(Date.UTC(2026, 11, 9, h));
    const groups = duplicateGroups([
      { _id: "a", admin: "u1", model: "DN2101", lastHeartbeatAt: t(10) },
      { _id: "b", admin: "u1", model: "DN2101", lastHeartbeatAt: t(12) },
      { _id: "c", admin: "u1", model: "dn2101", lastSeenAt: t(11) },
      { _id: "d", admin: "u2", model: "DN2101", lastHeartbeatAt: t(9) }, // another user's phone
      { _id: "e", admin: "u1", model: "SM-S931B", lastHeartbeatAt: t(8) }, // only one of these
      { _id: "f", admin: "u1", model: "", lastHeartbeatAt: t(8) }, // no model: never merged
      { _id: "g", admin: "u1", model: "", lastHeartbeatAt: t(9) },
    ]);
    assert.strictEqual(groups.length, 1);
    assert.deepStrictEqual(groups[0].map((d) => d._id), ["b", "c", "a"], "newest first: b is kept");
  }

  // ---- allotmentBlock: telecaller calls only from the allotted phone + SIM ----
  {
    const { allotmentBlock } = require("./mobileController")._internals;
    const tc = { enabled: true, device: "d1", simId: "8" };
    const row = (simId, viaApp = false) => ({ simId, viaApp });
    assert.strictEqual(allotmentBlock(tc, "d1", row("8")), null);
    assert.strictEqual(allotmentBlock(tc, "d2", row("8")), "not the allotted phone");
    assert.strictEqual(allotmentBlock(tc, "d1", row("1")), "not the allotted SIM");
    assert.strictEqual(allotmentBlock({ ...tc, simId: "" }, "d1", row("1")), null, "no SIM allotted: any SIM");
    assert.strictEqual(allotmentBlock({ ...tc, enabled: false }, "d2", row("1")), null, "not a telecaller");
    assert.strictEqual(allotmentBlock(null, "d2", row("1")), null);
    // Not bound to a phone: any phone and SIM
    assert.strictEqual(allotmentBlock({ enabled: true, device: null, simId: "" }, "d9", row("3")), null);
    // App calls only: dialled outside the app (or incoming) is refused
    const appOnly = { enabled: true, device: null, appCallsOnly: true };
    assert.strictEqual(allotmentBlock(appOnly, "d9", row("3")), "not placed from the app");
    assert.strictEqual(allotmentBlock(appOnly, "d9", row("3", true)), null);
    assert.strictEqual(allotmentBlock({ ...tc, appCallsOnly: true }, "d2", row("8", true)), "not the allotted phone");
  }

  // ---- telecaller month, incentive, salary slip numbers, salary date ----
  {
    const { monthRange, incentiveOf, computePay, previousMonth } = require("../services/payslips");
    const r = monthRange("2026-12");
    assert.strictEqual(r.from.toISOString(), "2026-11-30T18:30:00.000Z", "1 Dec 00:00 IST");
    assert.strictEqual(r.to.toISOString(), "2026-12-31T18:30:00.000Z");
    assert.strictEqual(r.days, 31);
    assert.strictEqual(monthRange("2026-02").days, 28);
    assert.strictEqual(monthRange("", new Date("2026-11-30T19:00:00Z")).month, "2026-12", "already December in India");
    assert.strictEqual(incentiveOf(250000, 5), 12500);

    const setup = { salary: 31000, incentivePct: 5, paidLeaves: 2 };
    const leaves = [{ half: false }, { half: true }, { half: false }, { half: false }]; // 3.5 days
    const pay = computePay(setup, 31, leaves, [{ value: 100000 }, { value: 20000 }]);
    assert.strictEqual(pay.leaveDays, 3.5);
    assert.strictEqual(pay.unpaidLeaves, 1.5, "2 free leaves");
    assert.strictEqual(pay.leaveDeduction, 1500, "1000 a day");
    assert.strictEqual(pay.incentive, 6000);
    assert.strictEqual(pay.net, 31000 - 1500 + 6000);
    assert.strictEqual(computePay(setup, 31, [{}], []).leaveDeduction, 0, "within free leaves");
    assert.strictEqual(computePay({ salary: 1000 }, 30, Array(40).fill({}), []).net, 0, "never below zero");

    // Week off: 13 Dec 2026 is a Sunday
    const { isWeekOff } = require("../services/payslips");
    assert.strictEqual(isWeekOff({ weekOffs: [0] }, "2026-12-13"), true);
    assert.strictEqual(isWeekOff({ weekOffs: [0] }, "2026-12-14"), false);
    assert.strictEqual(isWeekOff({ weekOffs: [6, 0] }, "2026-12-12"), true);
    assert.strictEqual(isWeekOff(null, "2026-12-13"), false);

    // Salary date: on 5 Dec (India) last month is November
    assert.deepStrictEqual(previousMonth(new Date("2026-12-05T04:00:00Z")), { month: "2026-11", today: 5 });
    assert.deepStrictEqual(previousMonth(new Date("2027-01-01T00:00:00Z")).month, "2026-12", "Jan 1 → December");
  }

  // ---- me: India day boundaries for today's stats ----
  {
    const { dayStart, istDate } = require("./meController")._internals;
    assert.strictEqual(dayStart(new Date("2026-12-09T20:00:00Z")).toISOString(), "2026-12-09T18:30:00.000Z", "1:30 am on 10 Dec");
    assert.strictEqual(dayStart(new Date("2026-12-09T10:00:00Z")).toISOString(), "2026-12-08T18:30:00.000Z");
    assert.strictEqual(istDate(new Date("2026-12-09T19:00:00Z")), "2026-12-10");
  }

  // ---- callResult: what happened on each captured call ----
  {
    const { callResult } = require("../models/CallRecord");
    const r = (direction, callType, durationSec) => callResult({ direction, callType, durationSec });
    assert.strictEqual(r("outbound", "outgoing", 95), "connected");
    assert.strictEqual(r("outbound", "outgoing", 0), "not-answered", "rang out or declined by them");
    assert.strictEqual(r("inbound", "incoming", 40), "connected");
    assert.strictEqual(r("missed", "missed", 0), "missed");
    assert.strictEqual(r("missed", "voicemail", 0), "missed");
    assert.strictEqual(r("missed", "rejected", 0), "rejected", "this phone declined it");
    assert.strictEqual(r("inbound", "blocked", 0), "blocked");
    assert.strictEqual(r("inbound", "external", 30), "connected", "answered on another device");
    // older app versions send no callType
    assert.strictEqual(r("outbound", undefined, 0), "not-answered");
    assert.strictEqual(r("outbound", undefined, 12), "connected");
    assert.strictEqual(r("missed", undefined, 0), "missed");
  }

  // ---- autoLogCall: a synced call updates its lead with no agent input ----
  {
    const Lead = require("../models/Lead");
    const { autoLogCall, recentAutoCall } = mobile._internals;
    const me = new mongoose.Types.ObjectId();
    const t0 = new Date("2026-12-09T06:00:00Z");
    const at = (min) => new Date(t0.getTime() + min * 60000);

    // connected outgoing call: a contact, new -> contacted, cadence starts
    const lead = new Lead({ businessName: "Test", stage: "new" });
    assert.ok(autoLogCall(lead, { startedAt: t0, result: "connected", direction: "outbound", durationSec: 134 }, me, "rahul"));
    const a = lead.activities[0];
    assert.strictEqual(a.type, "call");
    assert.strictEqual(a.auto, true);
    assert.strictEqual(a.note, "Connected (outgoing, 2m 14s) · auto");
    assert.strictEqual(lead.stage, "contacted");
    assert.strictEqual(lead.contactAttempts, 1);
    assert.ok(lead.nextFollowUpAt);

    // missed incoming call: only noted, does not count as our contact attempt
    assert.ok(autoLogCall(lead, { startedAt: at(60), result: "missed", direction: "missed", durationSec: 0 }, me, "rahul"));
    assert.strictEqual(lead.activities[1].type, "note");
    assert.strictEqual(lead.activities[1].note, "Missed call (incoming) · auto");
    assert.strictEqual(lead.contactAttempts, 1);

    // agent already logged a call after this one started: skip, no double count
    const manual = new Lead({ businessName: "Test", stage: "new" });
    manual.logActivity({ type: "call", note: "connected", at: at(3), by: me });
    assert.strictEqual(autoLogCall(manual, { startedAt: t0, result: "connected", direction: "outbound", durationSec: 40 }, me, "rahul"), false);
    assert.strictEqual(manual.activities.length, 1);
    assert.strictEqual(manual.contactAttempts, 1);

    // a call the agent logged an hour later is a different call: still auto-log this one
    const later = new Lead({ businessName: "Test", stage: "new" });
    later.logActivity({ type: "call", note: "connected", at: at(60), by: me });
    const callId = new mongoose.Types.ObjectId();
    assert.ok(autoLogCall(later, { _id: callId, startedAt: t0, result: "connected", direction: "outbound", durationSec: 40 }, me, "rahul"));
    assert.strictEqual(String(later.activities[1].callRecord), String(callId), "linked to its call for the recording");

    // backfill: only calls missing from the timeline and not logged by hand
    {
      const { missingActivities } = require("../utils/backfillCallActivities");
      const onIt = new mongoose.Types.ObjectId();
      const handLogged = new mongoose.Types.ObjectId();
      const missing = new mongoose.Types.ObjectId();
      const l = new Lead({ businessName: "Test", stage: "new" });
      l.activities.push({ type: "call", at: t0, by: me, auto: true, callRecord: onIt });
      l.activities.push({ type: "call", at: at(122), by: me }); // agent logged the 2h call by hand
      const calls = [
        { _id: onIt, admin: me, startedAt: t0, result: "connected", direction: "outbound", durationSec: 30 },
        { _id: handLogged, admin: me, startedAt: at(120), result: "connected", direction: "outbound", durationSec: 60 },
        { _id: missing, admin: me, startedAt: at(300), result: "missed", direction: "missed", durationSec: 0 },
      ];
      const entries = missingActivities(l, calls, () => "rahul");
      assert.strictEqual(entries.length, 1);
      assert.strictEqual(String(entries[0].callRecord), String(missing));
      assert.strictEqual(entries[0].type, "note", "missed call: noted, not a contact");
      assert.strictEqual(entries[0].byName, "rahul");
    }

    // another agent's call on the same lead doesn't block mine
    const other = new Lead({ businessName: "Test", stage: "new" });
    other.logActivity({ type: "call", at: at(3), by: new mongoose.Types.ObjectId() });
    assert.ok(autoLogCall(other, { startedAt: t0, result: "not-answered", direction: "outbound", durationSec: 0 }, me, "rahul"));
    assert.strictEqual(other.activities[1].note, "Not answered (outgoing) · auto");

    // agent logs after the sync: recentAutoCall finds the auto call to replace
    const fresh = new Lead({ businessName: "Test", stage: "new" });
    autoLogCall(fresh, { startedAt: t0, result: "connected", direction: "outbound", durationSec: 20 }, me, "rahul");
    assert.ok(recentAutoCall(fresh, me, at(10).getTime()), "within 30 min");
    assert.strictEqual(recentAutoCall(fresh, me, at(45).getTime()), null, "too old: a new call");
    assert.strictEqual(recentAutoCall(fresh, new mongoose.Types.ObjectId(), at(10).getTime()), null, "someone else");
  }

  // ---- parseLocation: a valid fix, else null (keep the old one) ----
  {
    const { parseLocation } = mobile._internals;
    const now = new Date("2026-12-09T08:00:00Z");
    const fix = parseLocation(
      { lat: 19.1197, lng: 72.8468, accuracyM: 23.6, at: "2026-12-09T07:55:00Z", place: "  Andheri West, Mumbai " },
      now,
    );
    assert.deepStrictEqual(fix, {
      lat: 19.1197, lng: 72.8468, accuracyM: 24, at: new Date("2026-12-09T07:55:00Z"), place: "Andheri West, Mumbai",
    });
    assert.strictEqual(parseLocation(null, now), null);
    assert.strictEqual(parseLocation({ lat: "x", lng: 1 }, now), null, "not a number");
    assert.strictEqual(parseLocation({ lat: 91, lng: 1 }, now), null, "out of range");
    assert.strictEqual(parseLocation({ lat: 0, lng: 0 }, now), null, "0,0 is a missing fix");
    const future = parseLocation({ lat: 19, lng: 72, at: "2027-01-01T00:00:00Z" }, now);
    assert.strictEqual(future.at.getTime(), now.getTime(), "future time clamped to now");
    assert.strictEqual(parseLocation({ lat: 19, lng: 72, accuracyM: -5 }, now).accuracyM, null);
  }

  // ---- followUpRange: one valid window, else null ----
  {
    const { followUpRange } = mobile._internals;
    const r = followUpRange("2026-12-07T00:00:00.000Z", "2026-12-07T23:59:59.999Z");
    assert.ok(r && r.$gte instanceof Date && r.$lte instanceof Date);
    assert.strictEqual(followUpRange(undefined, "2026-12-07"), null, "needs both ends");
    assert.strictEqual(followUpRange("nope", "2026-12-07"), null, "bad date");
    assert.strictEqual(followUpRange("2026-12-08", "2026-12-07"), null, "from after to");
    assert.strictEqual(followUpRange("2026-01-01", "2026-12-31"), null, "more than 31 days");
  }

  // ---- device admin is manager-only ----
  {
    const res = fakeRes();
    await mobile.listDevices({ admin: { role: "team", id: "A1" } }, res);
    assert.strictEqual(res.statusCode, 403, "team members can't list devices");
    const res2 = fakeRes();
    await mobile.revokeDevice({ admin: { role: "team", id: "A1" }, params: { id: "x" } }, res2);
    assert.strictEqual(res2.statusCode, 403, "team members can't revoke devices");
  }

  // ---- call tasks: validation + manager-only (no DB reached) ----
  {
    const team = { role: "team", id: "A1" };
    let res = fakeRes();
    await mobile.ackTask({ admin: team, params: { id: "x" }, body: { status: "bogus" } }, res);
    assert.strictEqual(res.statusCode, 400, "ack needs seen|done");
    res = fakeRes();
    await mobile.ackTask({ admin: team, params: { id: "not-an-id" }, body: { status: "done" } }, res);
    assert.strictEqual(res.statusCode, 404, "bad task id is not found");
    for (const h of ["createTask", "listLeadTasks", "cancelTask"]) {
      res = fakeRes();
      await mobile[h]({ admin: team, params: { id: "x" }, query: {}, body: {} }, res);
      assert.strictEqual(res.statusCode, 403, `${h} is manager-only`);
    }
    res = fakeRes();
    await mobile.createTask({ admin: { role: "admin", id: "M1" }, body: { leadId: "nope" } }, res);
    assert.strictEqual(res.statusCode, 400, "createTask needs a valid leadId");
    res = fakeRes();
    await mobile.listLeadTasks({ admin: { role: "super", id: "S1" }, query: {} }, res);
    assert.strictEqual(res.statusCode, 400, "listLeadTasks needs leadId");
  }

  // ---- every route handler is wired ----
  for (const name of [
    "registerDevice", "setConsent", "deviceHeartbeat", "listDevices", "revokeDevice", "restoreDevice",
    "getMyTasks", "ackTask", "listLeadTasks", "createTask", "cancelTask", "getLeads", "getLead", "createLead", "logOutcome",
    "syncCallLogs", "getCalls", "convertCallToLead",
    "presignRecording", "confirmRecording", "getRecordingUrl",
  ]) {
    assert.strictEqual(typeof mobile[name], "function", `missing handler: ${name}`);
  }

  console.log("mobile api: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

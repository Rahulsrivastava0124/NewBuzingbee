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

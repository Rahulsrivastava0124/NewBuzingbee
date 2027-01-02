// Run: node controllers/crmNotice.check.js
// Needs mongod, as companyIsolation.check.js does (or TEST_MONGO_URI).
// The CRM's bell: each person their own, by their role, and only what they can still open.
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
Object.assign(process.env, { JWT_SECRET: "notice-check-secret-that-is-long-enough-0123456789" });
delete process.env.CRM_MONGO_URI;
delete process.env.FIREBASE_PROJECT_ID;

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const Device = require("../models/Device");
const FacebookPage = require("../models/FacebookPage");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Notice = require("../models/Notice");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { tellNewLead } = require("../services/notices");
const { inCompany } = require("../utils/tenant");

const startMongo = async () => {
  if (process.env.TEST_MONGO_URI) return { uri: process.env.TEST_MONGO_URI, stop: () => {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crm-notice-check-"));
  const port = 28300 + (process.pid % 90);
  const proc = spawn("mongod", ["--dbpath", dir, "--port", String(port), "--bind_ip", "127.0.0.1", "--quiet"], { stdio: "ignore" });
  await new Promise((resolve, reject) => {
    proc.once("error", () => reject(new Error("mongod is not installed. Set TEST_MONGO_URI to an empty test database.")));
    proc.once("spawn", resolve);
  });
  return {
    uri: `mongodb://127.0.0.1:${port}/check`,
    stop: () => new Promise((done) => proc.once("exit", () => (fs.rmSync(dir, { recursive: true, force: true }), done())) && proc.kill()),
  };
};

const main = async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/crm", require("../routes/crmRoutes"));
  app.use("/api/leads", require("../routes/leadRoutes"));
  app.use("/api/mobile", require("../routes/mobileRoutes"));
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (who, method, url, body) => {
    const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${who.token}` }, body: body && JSON.stringify(body) });
    return { status: res.status, json: await res.json() };
  };
  const bell = async (who) => (await call(who, "GET", "/crm/notices")).json;
  const titles = async (who) => (await bell(who)).notices.map((n) => n.title);
  const waits = async (who) => (await bell(who)).waiting.map((w) => w.key.split(":")[0]);
  const until = async (test, what) => {
    for (let i = 0; i < 60; i += 1) {
      if (await test()) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail(what);
  };

  const make = async (name, state = {}) => {
    const company = await Company.create({ name, plan: "start", ...state });
    const of = (fn) => inCompany(company._id, fn);
    const person = async (username, extra) => {
      const p = await of(() => Admin.create({ username, email: `${username}@${name}.test`, ...extra }));
      return { id: String(p._id), token: jwt.sign({ id: String(p._id) }, process.env.JWT_SECRET, { expiresIn: "1h" }) };
    };
    return { of, company, person, owner: await person("Owner", { role: "admin", isOwner: true }), asha: await person("Asha", { role: "team", telecaller: { enabled: true } }), ravi: await person("Ravi", { role: "team", telecaller: { enabled: true } }) };
  };
  const a = await make("aaa");
  const b = await make("bbb");

  // ---- a lead given to someone
  assert.deepStrictEqual(await bell(a.asha), { success: true, notices: [], waiting: [] });
  const made = await call(a.owner, "POST", "/leads", { businessName: "Rao Foods", owner: a.asha.id });
  assert.strictEqual(made.status, 201);
  const lead = made.json.lead._id;
  await until(async () => (await titles(a.asha)).length === 1, "Asha is told");
  const [told] = (await bell(a.asha)).notices;
  assert.deepStrictEqual([told.title, told.lead, told.read], ["New lead assigned", lead, false]);
  assert.match(told.body, /^Rao Foods \(/);
  assert.deepStrictEqual(await titles(a.owner), [], "not the one who gave it");
  for (const other of [a.ravi, b.owner, b.asha]) assert.deepStrictEqual(await titles(other), [], "nor anyone else, here or at another client");

  // ---- seen: as far as what was shown, and only their own
  assert.strictEqual((await call(a.asha, "PUT", "/crm/notices/read", {})).status, 400);
  assert.strictEqual((await call(a.asha, "PUT", "/crm/notices/read", { upTo: { $gt: "" } })).status, 400);
  await call(a.ravi, "PUT", "/crm/notices/read", { upTo: new Date().toISOString() });
  await call(a.asha, "PUT", "/crm/notices/read", { upTo: new Date(new Date(told.at) - 1).toISOString() });
  assert.strictEqual((await bell(a.asha)).notices[0].read, false);
  assert.strictEqual((await call(a.asha, "PUT", "/crm/notices/read", { upTo: told.at })).status, 200);
  assert.strictEqual((await bell(a.asha)).notices[0].read, true);

  // ---- given on to Ravi: his now, and gone from Asha's
  assert.strictEqual((await call(a.owner, "PUT", `/leads/${lead}`, { owner: a.ravi.id })).status, 200);
  await until(async () => (await titles(a.ravi)).length === 1, "Ravi is told");
  assert.deepStrictEqual(await titles(a.asha), [], "a lead she can't open any more");

  // ---- asked to call it, until the call is made
  const task = (await call(a.owner, "POST", "/mobile/admin/tasks", { leadId: lead, note: "Ask about the menu" })).json;
  await until(async () => (await titles(a.ravi)).includes("Call request"), "asked to call");
  await call(a.ravi, "POST", `/mobile/tasks/${task.task.id}/ack`, { status: "done" });
  assert.deepStrictEqual(await titles(a.ravi), ["New lead assigned"], "done, so gone");

  // ---- cleared: the one opened, or all shown; only ever their own
  const [mine] = (await bell(a.ravi)).notices;
  for (const wrong of [{}, { id: "x" }, { id: { $ne: null } }]) assert.strictEqual((await call(a.ravi, "PUT", "/crm/notices/clear", wrong)).status, 400);
  await call(a.asha, "PUT", "/crm/notices/clear", { id: mine.id });
  await call(b.owner, "PUT", "/crm/notices/clear", { upTo: new Date().toISOString() });
  assert.strictEqual((await bell(a.ravi)).notices.length, 1, "not by anyone else");
  assert.strictEqual((await call(a.ravi, "PUT", "/crm/notices/clear", { id: mine.id })).status, 200);
  assert.deepStrictEqual(await titles(a.ravi), []);
  await a.of(() => Notice.create([1, 2].map((n) => ({ to: a.ravi.id, title: `Old ${n}` }))));
  await call(a.ravi, "PUT", "/crm/notices/clear", { upTo: (await bell(a.ravi)).notices[0].at });
  assert.deepStrictEqual(await titles(a.ravi), []);

  // ---- a lead that came by itself: whoever it goes to, and who runs the CRM
  const come = (owner) =>
    a.of(async () => {
      const l = await Lead.create({ leadId: `L-${owner || "none"}`, businessName: "From Meta", owner });
      await tellNewLead(l, "Meta");
    });
  await come(a.ravi.id);
  await until(async () => (await titles(a.owner)).length === 1 && (await titles(a.ravi)).length === 1, "both");
  assert.deepStrictEqual(await titles(a.owner), ["New lead from Meta"]);
  await come(null);
  await until(async () => (await titles(a.owner)).length === 2, "the owner, to give it to someone");

  // ---- what waits, by role
  await a.of(async () => {
    await Leave.create({ admin: a.asha.id, date: "2027-01-05", reason: "Wedding", status: "pending" });
    await Device.create({ admin: a.ravi.id, deviceId: "p1", lastHeartbeatAt: new Date(Date.now() - 3 * 3600000) });
    await FacebookPage.create({ pageId: "1", name: "Rao Page", tokenEncrypted: "x", seenTo: new Date(), problem: "Busy" });
    await WhatsAppMessage.create({ wamid: "1", direction: "in", phone: "919876543210", text: "Hi", at: new Date() });
    await WhatsAppMessage.create({ wamid: "2", direction: "in", phone: "919876500000", text: "Hi", at: new Date(Date.now() - 60000) });
    await WhatsAppMessage.create({ wamid: "3", direction: "out", phone: "919876500000", text: "Hello", at: new Date() });
  });
  assert.deepStrictEqual(await waits(a.owner), ["leadAds", "unassigned", "chats", "leave", "phones"]);
  const lines = (await bell(a.owner)).waiting.map((w) => w.text);
  assert.ok(lines.includes("Asha asks for leave on 5 Jan") && lines.includes("1 lead is not given to anyone") && lines.includes("1 customer is waiting for an answer on WhatsApp"), lines.join("\n"));
  assert.deepStrictEqual(await waits(a.ravi), ["followUps"], "a telecaller: only their own work");
  assert.deepStrictEqual((await bell(b.owner)).waiting, [], "nothing of another client's");

  // ---- the leave is answered
  const leave = await a.of(() => Leave.findOne());
  assert.strictEqual((await call(a.owner, "PATCH", `/mobile/admin/telecallers/${a.asha.id}/leaves/${leave._id}`, { status: "approved" })).status, 200);
  await until(async () => (await titles(a.asha))[0] === "Leave approved", "she is told");
  assert.ok(!(await waits(a.owner)).includes("leave"), "and it waits no more");

  // ---- the plan: the owner's alone, and a bell can be read after it is over
  const c = await make("ccc", { endsAt: new Date(Date.now() + 3 * 86400000) });
  assert.deepStrictEqual([await waits(c.owner), await waits(c.asha)], [["plan"], []]);
  const d = await make("ddd", { endsAt: new Date(Date.now() - 60 * 86400000) });
  assert.strictEqual((await call(d.owner, "PUT", "/crm/notices/read", { upTo: new Date().toISOString() })).status, 200);
  assert.strictEqual((await call(d.owner, "POST", "/leads", { businessName: "x" })).status, 402, "nothing else is open");

  await Notice.init();
  assert.ok((await Notice.collection.indexes()).some((i) => i.expireAfterSeconds === 30 * 86400), "kept for 30 days");
  server.close();
};

(async () => {
  const mongo = await startMongo();
  try {
    await mongoose.connect(mongo.uri);
    await main();
    console.log("The CRM's bell: all checks passed");
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
})().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);

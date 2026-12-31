// Run: node controllers/crmCampaign.check.js
// Needs mongod, as companyIsolation.check.js does (or TEST_MONGO_URI). Meta is played by a stand-in.
// Who a campaign may go to, that each gets it once, what comes back, and that each client's stays its own.
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
Object.assign(process.env, { JWT_SECRET: "campaign-check-secret-that-is-long-enough-0123456789", META_APP_ID: "1", META_APP_SECRET: "app-secret", META_WHATSAPP_CONFIG_ID: "2", META_GRAPH_VERSION: "" });
delete process.env.CRM_MONGO_URI;

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const Account = require("../models/WhatsAppAccount");
const Message = require("../models/WhatsAppMessage");
const Campaign = require("../models/WhatsAppCampaign");
const Person = require("../models/WhatsAppCampaignPerson");
const { forgetEveryone } = require("../middleware/authMiddleware");
const { wordOf } = require("../services/whatsappOffers");
const { isOpen, runCampaigns } = require("../services/whatsappCampaigns");
const { encrypt } = require("../utils/secretBox");
const { inCompany } = require("../utils/tenant");

assert.deepStrictEqual(["STOP", " stop. ", "Stop promotions", "band karo", "please don't stop", "START", "ok"].map(wordOf), ["stop", "stop", "stop", "stop", "", "start", ""]);
const india = (time) => new Date(`2026-12-31T${time}+05:30`);
assert.deepStrictEqual(["08:59:59", "09:00:00", "19:59:59", "20:00:00"].map((t) => isOpen(india(t))), [false, true, true, false]);

// ---- Meta's stand-in
const template = { id: "70001", name: "new_year", language: "en", category: "MARKETING", status: "APPROVED", components: [{ type: "BODY", text: "Hi {{1}}, 10% off this week." }] };
const meta = { sent: [], refuse: {}, gone: false };
const realFetch = global.fetch;
global.fetch = async (url, options = {}) => {
  if (!String(url).startsWith("https://graph.facebook.com/")) return realFetch(url, options);
  const at = new URL(url).pathname;
  if (at.endsWith("/message_templates")) return Response.json({ data: meta.gone ? [] : [template] });
  const body = JSON.parse(options.body);
  const code = meta.refuse[body.to];
  if (code) return Response.json({ error: { code, message: `no ${code}` } }, { status: 400 });
  meta.sent.push([at.split("/")[2], body.to, body.template.components[0].parameters[0].text]);
  return Response.json({ messages: [{ id: `wamid.${meta.sent.length}` }] });
};

const startMongo = async () => {
  if (process.env.TEST_MONGO_URI) return { uri: process.env.TEST_MONGO_URI, stop: () => {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crm-campaign-check-"));
  const port = 28100 + (process.pid % 90);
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
  app.use(express.json({ verify: (req, _res, bytes) => { req.rawBody = bytes; } }));
  app.use("/api/hooks", require("../routes/hookRoutes"));
  app.use("/api/crm", require("../routes/crmRoutes"));
  app.use("/api/leads", require("../routes/leadRoutes"));
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (who, method, url, body) => {
    const res = await fetch(`${base}${url}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${who}` }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  const hook = async (value) => {
    const text = JSON.stringify({ entry: [{ id: "11111", changes: [{ field: "messages", value }] }] });
    const sign = `sha256=${crypto.createHmac("sha256", "app-secret").update(text).digest("hex")}`;
    assert.strictEqual((await fetch(`${base}/hooks/whatsapp`, { method: "POST", headers: { "Content-Type": "application/json", "X-Hub-Signature-256": sign }, body: text })).status, 200);
  };
  await Promise.all([Account.init(), Message.init(), Person.init()]);

  const who = {};
  const ids = {};
  for (const [tag, waba] of [["A", "11111"], ["B", "22222"]]) {
    const company = await Company.create({ name: tag, plan: "grow" });
    ids[tag] = company._id;
    await inCompany(company._id, async () => {
      const owner = await Admin.create({ username: "Owner", email: `${tag}@check.test`, role: "admin", isOwner: true });
      who[tag] = jwt.sign({ id: String(owner._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
      await Account.create({ wabaId: waba, phoneNumberId: `${waba}9`, tokenEncrypted: encrypt(`key-${tag}`), ready: true });
    });
  }
  const { A: a, B: b } = who;
  const inA = (fn) => inCompany(ids.A, fn);
  let n = 0;
  const lead = (company, phone, more = {}) =>
    inCompany(ids[company], () => Lead.create({ leadId: `L-${++n}`, businessName: `Shop ${n}`, contactPerson: `Person ${n}`, phone, offers: { yes: true, how: "On a call" }, ...more }));
  const asha = await lead("A", "98765 43201");
  await lead("A", "9876543202");
  await lead("A", "9876543203", { stage: "contacted" });
  await lead("A", "+91 9876543201"); // the same number again
  const quiet = await lead("A", "9876543204", { offers: undefined });
  await lead("A", "9876543205", { doNotContact: true });
  await lead("A", "12");
  await lead("B", "9876543209");

  // ---- who it may go to
  const count = async (audience) => { const { people, left } = await call(a, "POST", "/crm/campaigns/count", { audience }); return [people, left]; };
  assert.deepStrictEqual(await count({}), [3, { same: 1, noYes: 1, doNotContact: 1, noPhone: 1 }]);
  assert.deepStrictEqual(await count({ stages: ["contacted"] }), [1, {}]);
  assert.strictEqual((await count({ stages: ["made-up"], days: 7 }))[0], 3, "a stage that isn't there filters nothing");

  // the yes is written with where it came from
  const offers = (id, value) => call(a, "PUT", `/leads/${id}`, { offers: value });
  assert.strictEqual((await offers(quiet._id, { yes: true })).status, 400);
  assert.strictEqual((await offers(quiet._id, { yes: true, how: "In the shop" })).lead.offers.byName, "Owner");
  assert.strictEqual((await count({}))[0], 4);
  const yesAt = (await inA(() => Lead.findById(quiet._id).lean())).offers.at;
  await offers(quiet._id, { yes: true, how: "In the shop" });
  assert.deepStrictEqual((await inA(() => Lead.findById(quiet._id).lean())).offers.at, yesAt, "the form saved again: when they said yes stays");
  assert.strictEqual((await offers(quiet._id, { yes: false })).lead.offers.yes, false);
  const made = async (more) => (await call(a, "POST", "/leads", { businessName: "By hand", source: "website", ...more })).lead;
  const byHand = [await made({ offers: { yes: true, how: "In person" } }), await made({ offers: { yes: false, how: "" } })];
  assert.deepStrictEqual(byHand.map((l) => Boolean(l.offers?.yes)), [true, false]);
  await inA(() => Lead.deleteMany({ businessName: "By hand" }));

  // ---- making one
  const form = { name: "New year", templateId: "70001", audience: {}, fills: [{ part: "body", name: "1", from: "name", text: "there" }], when: "now" };
  const save = (body, id, by = a) => call(by, id ? "PUT" : "POST", `/crm/campaigns${id ? `/${id}` : ""}`, { ...form, ...body });
  const tomorrow = (time) => `${new Date(Date.now() + 86400000 + 330 * 60000).toISOString().slice(0, 10)}T${time}+05:30`;
  for (const [wrong, field] of [
    [{ name: " " }, "name"], [{ templateId: "" }, "templateId"], [{ templateId: "70009" }, "templateId"], [{ fills: [] }, "body.1"], [{ audience: { stages: ["won"] } }, "audience"],
    [{ when: "later" }, "sendAt"], [{ when: "later", sendAt: tomorrow("21:00") }, "sendAt"], [{ when: "later", sendAt: "2020-01-01T10:00+05:30" }, "sendAt"],
  ]) assert.ok((await save(wrong)).fields?.[field], JSON.stringify(wrong));
  assert.strictEqual((await save({ when: "soon" })).status, 400);
  const unfinished = (await save({ when: "draft", fills: [{ part: "body", name: "1", from: "name", text: "" }] })).id;
  assert.deepStrictEqual((await call(a, "GET", `/crm/campaigns/${unfinished}`)).campaign.fills, [{ part: "body", name: "1", from: "name", text: "" }], "what is filled in so far stays");
  assert.strictEqual((await call(a, "DELETE", `/crm/campaigns/${unfinished}`)).status, 200);
  const draft = (await save({ when: "draft", templateId: "", fills: [] })).id;
  assert.ok(draft, "a draft needs only a name");
  assert.strictEqual((await save({ when: "later", sendAt: tomorrow("10:00") }, draft)).status, 200);
  const list = async (by = a) => (await call(by, "GET", "/crm/campaigns")).campaigns;
  assert.deepStrictEqual((await list()).map((c) => [c.status, c.counts.people]), [["scheduled", 3]]);

  // ---- sending: at noon, so this passes at any hour
  const noon = india("12:00:00");
  const tick = () => runCampaigns(new Date(noon));
  await tick();
  assert.strictEqual(meta.sent.length, 0, "not before its time");
  assert.strictEqual((await call(a, "POST", `/crm/campaigns/${draft}/stop`)).status, 200);
  assert.strictEqual((await list())[0].status, "draft");
  assert.strictEqual((await save({}, draft)).status, 200);
  await runCampaigns(india("20:30:00"));
  assert.strictEqual(meta.sent.length, 0, "not at night");
  meta.refuse["919876543202"] = 131026;
  meta.refuse["919876543203"] = 130429;
  await tick();
  assert.deepStrictEqual([(await list())[0].status, meta.sent.length], ["sending", 1], "Meta wants a pause");
  delete meta.refuse["919876543203"];
  await Promise.all([tick(), tick()]);
  assert.deepStrictEqual(meta.sent.map((s) => s[1]).sort(), ["919876543201", "919876543203"], "one each");
  assert.strictEqual(meta.sent.find((s) => s[1] === "919876543201")[2].startsWith("Person"), true, "with their name");
  assert.strictEqual((await save({}, draft)).status, 400, "it has gone");

  // ---- what comes back
  const wamid = `wamid.${meta.sent.findIndex((s) => s[1] === "919876543201") + 1}`;
  await hook({ statuses: [{ id: wamid, status: "read", recipient_id: "919876543201" }] });
  const writes = (phone, body, id = `in.${++n}`) => hook({ messages: [{ id, from: phone, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body } }] });
  await writes("919876543201", "STOP");
  await writes("919876543201", "thanks");
  await writes("919876543203", "How much?");
  const [done] = await list();
  assert.deepStrictEqual([done.status, done.counts], ["completed", { people: 3, waiting: 0, skipped: 0, delivered: 1, read: 1, replied: 2, stops: 1, failed: 1 }]);
  const report = await call(a, "GET", `/crm/campaigns/${draft}`);
  assert.deepStrictEqual(report.people.map((p) => [p.phone.slice(-1), p.state, p.error, p.answer]).sort(), [["1", "read", "", "stop"], ["2", "failed", "no 131026", ""], ["3", "sent", "", "reply"]]);

  // STOP is for good: no switch in the CRM takes it back
  assert.strictEqual((await count({}))[1].stopped, 2, "both leads of that number");
  assert.strictEqual((await offers(asha._id, { yes: false })).status, 200);
  assert.match((await offers(asha._id, { yes: true, how: "On a call" })).message, /STOP/);
  await writes("919876543201", "Start");
  assert.strictEqual((await offers(asha._id, { yes: true, how: "On a call" })).status, 200);

  // ---- 2 a week; one that failed is none
  await save({ audience: { stages: ["contacted"] } });
  await tick();
  assert.deepStrictEqual(await count({}), [2, { same: 1, noYes: 1, doNotContact: 1, noPhone: 1, enough: 1 }]);
  await inA(() => Message.updateMany({}, { $set: { at: new Date(Date.now() - 8 * 86400000) } }));
  assert.strictEqual((await count({}))[0], 3, "a week later again");

  // ---- changed their mind between the list and the message
  const third = (await save({})).id;
  meta.refuse["919876543201"] = meta.refuse["919876543202"] = meta.refuse["919876543203"] = 130429;
  await tick();
  meta.refuse = {};
  await inA(() => Lead.updateMany({ phone: /43202/ }, { $set: { offers: { yes: false } } }));
  assert.strictEqual((await call(a, "DELETE", `/crm/campaigns/${third}`)).status, 400, "not while it is being sent");
  assert.strictEqual((await call(a, "POST", `/crm/campaigns/${third}/stop`)).status, 200);
  const before = meta.sent.length;
  await tick();
  assert.strictEqual(meta.sent.length, before, "stopped");
  assert.strictEqual((await call(a, "POST", `/crm/campaigns/${third}/resume`)).status, 200);
  await tick();
  const after = (await call(a, "GET", `/crm/campaigns/${third}`)).campaign;
  assert.deepStrictEqual([after.status, after.counts.people, after.counts.skipped, meta.sent.length - before], ["completed", 2, 1, 2]);
  assert.strictEqual((await call(a, "POST", `/crm/campaigns/${third}/resume`)).status, 400);

  // a server that went down while sending: not sent a second time
  const half = (await save({ audience: { stages: ["contacted"] }, when: "draft" })).id;
  await inA(async () => {
    await Campaign.updateOne({ _id: half }, { $set: { status: "sending", listed: true } });
    await Person.create({ campaign: half, phone: "919876543203", state: "sending" });
    await Person.collection.updateOne({ campaign: new mongoose.Types.ObjectId(half) }, { $set: { updatedAt: new Date(Date.now() - 3600000) } });
  });
  const at = meta.sent.length;
  await tick();
  assert.deepStrictEqual([meta.sent.length, (await call(a, "GET", `/crm/campaigns/${half}`)).campaign.counts.failed], [at, 1]);

  // ---- each client's own
  assert.deepStrictEqual(await list(b), []);
  for (const [method, end] of [["GET", ""], ["POST", "/stop"], ["DELETE", ""], ["PUT", ""]]) assert.strictEqual((await call(b, method, `/crm/campaigns/${half}${end}`, method === "PUT" ? form : undefined)).status, 404, method);
  await save({}, "", b);
  await tick();
  assert.deepStrictEqual(meta.sent.at(-1).slice(0, 2), ["222229", "919876543209"], "from their own number, to their own lead");
  assert.strictEqual(meta.sent.length, at + 1);

  // ---- what stops it by itself: the template, the plan
  await inA(() => Message.updateMany({}, { $set: { at: new Date(Date.now() - 8 * 86400000) } }));
  const last = (await save({})).id;
  meta.gone = true;
  await tick();
  assert.match((await call(a, "GET", `/crm/campaigns/${last}`)).campaign.problem, /template/);
  meta.gone = false;
  await call(a, "POST", `/crm/campaigns/${last}/resume`);
  await Company.updateOne({ _id: ids.A }, { $set: { plan: "boost" } });
  forgetEveryone();
  assert.strictEqual((await call(a, "GET", "/crm/whatsapp")).automation, true, "Boost Up has that one");
  await tick();
  assert.match((await call(a, "GET", `/crm/campaigns/${last}`)).campaign.problem, /plan/);
  assert.deepStrictEqual([(await save({})).status, (await call(a, "POST", `/crm/campaigns/${last}/resume`)).status], [403, 403], "Grow only");
  assert.strictEqual((await call(a, "GET", "/crm/campaigns")).included, false);
  assert.ok((await list()).length, "those already made can still be seen");
  assert.strictEqual((await call(a, "DELETE", `/crm/campaigns/${last}`)).status, 200);
  assert.strictEqual(await inA(() => Person.countDocuments({ campaign: last })), 0);
  assert.strictEqual(meta.sent.length, at + 1);
  server.close();
  console.log("WhatsApp campaigns: all checks passed");
};

(async () => {
  const mongo = await startMongo();
  let code = 0;
  try {
    await mongoose.connect(mongo.uri, { serverSelectionTimeoutMS: 20000, dbName: "check_campaign" }); // its own: on GitHub all the checks share one mongod
    await main();
  } catch (err) {
    console.error(err);
    code = 1;
  }
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(code);
})();

// Run: node controllers/crmWhatsapp.check.js
// Needs mongod, as companyIsolation.check.js does (or TEST_MONGO_URI). Meta is played by a stand-in.
// Joining a number, templates, sending, the message a new lead gets, and Meta's webhooks: each client's stays its own.
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
Object.assign(process.env, {
  JWT_SECRET: "whatsapp-check-secret-that-is-long-enough-0123456789",
  META_APP_ID: "1", META_APP_SECRET: "app-secret", META_WHATSAPP_CONFIG_ID: "2", META_WEBHOOK_VERIFY_TOKEN: "our-word", META_GRAPH_VERSION: "",
});
delete process.env.CRM_MONGO_URI;

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const Account = require("../models/WhatsAppAccount");
const Message = require("../models/WhatsAppMessage");
const { inCompany, acrossCompanies } = require("../utils/tenant");
const { allowMoreNumbers } = require("../utils/setUpHome");
const { welcomeLead } = require("../services/whatsappSend");
const { readTemplate, fillTemplate, view } = require("../services/whatsappTemplates");

// ---- the template form, no server needed
const form = { name: "Order Ready", category: "UTILITY", language: "en", body: "Hi {{ 1 }}, order {{2}} is ready.", examples: ["Asha", "A-12"], buttons: [{ type: "URL", text: "Track", url: "https://a.test/x" }, { type: "QUICK_REPLY", text: "Thanks" }] };
const made = readTemplate(form).value;
assert.strictEqual(made.name, "order_ready");
assert.deepStrictEqual(made.components[0], { type: "BODY", text: "Hi {{1}}, order {{2}} is ready.", example: { body_text: [["Asha", "A-12"]] } });
assert.deepStrictEqual(made.components[1].buttons.map((b) => b.type), ["QUICK_REPLY", "URL"], "quick replies together");
for (const [change, field] of [
  [{ name: "नमस्ते" }, "name"], [{ category: "AUTHENTICATION" }, "category"], [{ language: "xx" }, "language"], [{ body: "" }, "body"], [{ body: "{{1}} is ready" }, "body"],
  [{ body: "Hi {{1}}" }, "body"], [{ body: "Hi {{2}} there" }, "body"], [{ body: "Hi {{name}} there" }, "body"], [{ body: "Hi {{1}} {{2}} there" }, "body"], [{ examples: ["Asha"] }, "example1"],
  [{ buttons: [{ type: "URL", text: "Go", url: "javascript:alert(1)" }] }, "button0"], [{ footer: "x".repeat(61) }, "footer"], [{ header: "Hi {{1}}" }, "header"],
]) assert.ok(readTemplate({ ...form, ...change }).fields?.[field], JSON.stringify(change));

const approved = { id: "70001", status: "APPROVED", ...made };
assert.deepStrictEqual(fillTemplate(approved, { body: { 1: "Asha", 2: "A\n-12" } }), {
  template: { name: "order_ready", language: { code: "en" }, components: [{ type: "body", parameters: [{ type: "text", text: "Asha" }, { type: "text", text: "A -12" }] }] },
  text: "Hi Asha, order A -12 is ready.",
});
assert.ok(fillTemplate(approved, { body: { 1: "Asha" } }).error, "every blank");
assert.ok(fillTemplate({ ...approved, status: "PENDING" }, { body: { 1: "a", 2: "b" } }).error, "approved ones only");
assert.ok(view({ ...approved, components: [{ type: "HEADER", format: "IMAGE" }] }).cannotSend);
const named = { ...approved, parameter_format: "NAMED", components: [{ type: "BODY", text: "Hi {{first_name}}." }] };
assert.deepStrictEqual(fillTemplate(named, { body: { first_name: "Asha" } }).template.components[0].parameters, [{ type: "text", parameter_name: "first_name", text: "Asha" }]);

// ---- Meta's stand-in: each client's key opens only that client's account
const WABA = { AAA: "11111", BBB: "22222" };
const meta = { profile: { about: "Old", websites: ["https://old.test/"], vertical: "RETAIL" }, calls: [], second: false, pin: null, dead: false, onApp: false, refuse: "" };
const realFetch = global.fetch;
global.fetch = async (url, options = {}) => {
  if (!String(url).startsWith("https://graph.facebook.com/")) return realFetch(url, options);
  const u = new URL(url);
  const at = u.pathname.replace("/v27.0/", "");
  const method = options.method || "GET";
  const body = Buffer.isBuffer(options.body) ? options.body : options.body ? JSON.parse(options.body) : undefined;
  const no = (code, message) => Response.json({ error: { code, message } }, { status: 400 });
  meta.calls.push({ at, method, body, params: Object.fromEntries(u.searchParams) });
  if (at === "oauth/access_token") return u.searchParams.get("client_secret") === "app-secret" && WABA[u.searchParams.get("code")] ? Response.json({ access_token: `key-${u.searchParams.get("code")}` }) : no(100, "bad code");
  if (meta.dead) return no(190, "Key ended");
  if (at === "1/uploads") return Response.json({ id: "upload:9" });
  if (at === "upload:9") return options.headers.file_offset === "0" ? Response.json({ h: "4::photo" }) : no(100, "no offset");
  const tag = String(options.headers?.Authorization || "").replace("Bearer key-", "");
  if (![WABA[tag], `${WABA[tag]}9`, `${WABA[tag]}8`].includes(at.split("/")[0])) return no(200, "Not your account");
  // the latest first by itself; the real one refuses the sort its own docs give
  if (at.endsWith("/phone_numbers") && u.searchParams.has("sort")) return no(100, "(#100) Cannot sort");
  if (at.endsWith("/phone_numbers")) return Response.json({ data: [...(meta.second ? [{ id: `${WABA[tag]}8`, display_phone_number: `+91 ${tag} 2` }] : []), { id: `${WABA[tag]}9`, display_phone_number: `+91 ${tag}` }] });
  if (at.endsWith("/whatsapp_business_profile")) return Response.json(method === "GET" ? { data: [meta.profile] } : { success: true });
  if (u.searchParams.get("fields") === "health_status") {
    const [calls, papers] = [{ error_code: 138024, error_description: "SIP is not enabled" }, { error_code: 141010, error_description: "Not verified", possible_solution: "Verify it" }];
    return Response.json({ health_status: { can_send_message: "LIMITED", entities: [{ entity_type: "PHONE_NUMBER", errors: [calls], additional_info: ["Name not approved"] }, { entity_type: "WABA" }, { entity_type: "BUSINESS", errors: [papers] }] } });
  }
  if (at.endsWith("/register")) return meta.pin && body.pin !== meta.pin ? no(133005, "PIN mismatch") : Response.json({ success: true });
  if (at.endsWith("/message_templates")) return Response.json(method === "GET" ? { data: [{ ...approved, name: `${tag}_SECRET` }] } : { id: "70002", status: "PENDING", success: true });
  if (at.endsWith("/messages") && meta.refuse) return no(131000, meta.refuse);
  if (at.endsWith("/messages")) return Response.json({ messages: [{ id: `wamid.${tag}.${body.to}` }] });
  if (at.endsWith("/subscribed_apps")) return Response.json({ success: true });
  return Response.json({ display_phone_number: `+91 ${tag}`, verified_name: `${tag} Traders`, quality_rating: "GREEN", platform_type: meta.onApp ? "CLOUD_API" : "NOT_APPLICABLE" });
};
const did = (end, method) => meta.calls.filter((c) => c.at.endsWith(end) && c.method === method).length;

const startMongo = async () => {
  if (process.env.TEST_MONGO_URI) return { uri: process.env.TEST_MONGO_URI, stop: () => {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crm-whatsapp-check-"));
  const port = 27900 + (process.pid % 90);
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
    const res = await fetch(`${base}/crm/whatsapp${url}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${who}` }, body: body && JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) };
  };
  const hook = async (body, secret = "app-secret") => {
    const text = JSON.stringify(body);
    const sign = `sha256=${crypto.createHmac("sha256", secret).update(text).digest("hex")}`;
    return (await fetch(`${base}/hooks/whatsapp`, { method: "POST", headers: { "Content-Type": "application/json", "X-Hub-Signature-256": sign }, body: text })).status;
  };
  const news = (id, field, value) => ({ object: "whatsapp_business_account", entry: [{ id, changes: [{ field, value }] }] });

  await Promise.all([Account.init(), Message.init()]);
  const who = {};
  const ids = {};
  for (const tag of ["AAA", "BBB"]) {
    const company = await Company.create({ name: tag, plan: "boost" });
    ids[tag] = company._id;
    const owner = await inCompany(company._id, () => Admin.create({ username: "Owner", email: `${tag}@check.test`, role: "admin", isOwner: true }));
    who[tag] = jwt.sign({ id: String(owner._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
  }
  const a = who.AAA;
  const b = who.BBB;

  // nothing joined yet
  const first = await call(a, "GET", "");
  assert.deepStrictEqual([first.json.available, first.json.account], [true, null]);
  assert.ok(!first.text.includes("app-secret"), "the app's secret stays here");
  assert.strictEqual((await call(a, "GET", "/templates")).status, 400);

  // ---- joining
  for (const wrong of [{}, { code: "AAA", wabaId: "1/../2" }, { code: "AAA", wabaId: ["11111"] }, { code: "nope", wabaId: WABA.AAA }]) assert.strictEqual((await call(a, "POST", "/connect", wrong)).status, 400, JSON.stringify(wrong));
  assert.strictEqual((await call(a, "POST", "/connect", { code: "AAA", wabaId: WABA.BBB })).status, 400, "only the account its key opens");
  assert.strictEqual((await call(a, "POST", "/connect", { code: "AAA", wabaId: WABA.AAA, phoneNumberId: "99999" })).status, 400, "only a number on it");
  // a number with a PIN of its own: kept, then finished with it
  meta.pin = "123456";
  assert.strictEqual((await call(a, "POST", "/connect", { code: "AAA", wabaId: WABA.AAA, phoneNumberId: "111119" })).json.ready, false);
  const half = (await call(a, "GET", "")).json.account;
  assert.deepStrictEqual([half.ready, half.needsPin, half.problem], [false, true, "PIN mismatch"]);
  assert.strictEqual((await call(a, "POST", "/messages", { templateId: "70001", phone: "9876543210", body: { 1: "a", 2: "b" } })).status, 400, "not before it is ready");
  assert.strictEqual((await call(a, "POST", "/finish", { id: half.id, pin: "12" })).status, 400);
  for (const id of [undefined, "x", { $ne: 1 }]) assert.strictEqual((await call(a, "POST", "/finish", { id, pin: "123456" })).status, 404);
  assert.strictEqual((await call(a, "POST", "/finish", { id: half.id, pin: "123456" })).json.ready, true);
  meta.pin = null;
  const joined = await call(a, "GET", "");
  const mine = joined.json.account.id;
  assert.deepStrictEqual([joined.json.account.ready, joined.json.account.name, joined.json.account.quality], [true, "AAA Traders", "GREEN"]);
  const saved = await acrossCompanies(() => Account.findOne({ wabaId: WABA.AAA }).lean());
  assert.ok(!JSON.stringify(saved).includes("key-AAA") && !joined.text.includes(saved.tokenEncrypted), "the key is locked, and never leaves");
  // from the WhatsApp Business app: no number id, and not registered again
  assert.strictEqual((await call(b, "POST", "/connect", { code: "AAA", wabaId: WABA.AAA })).status, 400, "one account, one client");
  meta.onApp = true;
  const registered = did("/register", "POST");
  assert.strictEqual((await call(b, "POST", "/connect", { code: "BBB", wabaId: WABA.BBB })).json.ready, true);
  assert.strictEqual(did("/register", "POST"), registered);

  // ---- templates
  const list = await call(a, "GET", "/templates");
  assert.deepStrictEqual(list.json.templates.map((t) => [t.name, t.bodyVars]), [["AAA_SECRET", ["1", "2"]]]);
  assert.ok(!list.text.includes("BBB"));
  assert.ok((await call(a, "POST", "/templates", { ...form, body: "" })).json.fields.body);
  assert.strictEqual((await call(a, "POST", "/templates", form)).json.status, "PENDING");
  assert.strictEqual((await call(a, "DELETE", "/templates/70001")).status, 200);
  assert.deepStrictEqual(meta.calls.at(-1).params, { hsm_id: "70001", name: "AAA_SECRET" }, "that one only");
  assert.strictEqual((await call(a, "DELETE", "/templates/70009")).status, 404);

  // ---- sending, and what Meta says after
  const send = { templateId: "70001", phone: "98765 43210", body: { 1: "Asha", 2: "A-12" } };
  assert.ok((await call(a, "POST", "/messages", { ...send, phone: "12" })).json.fields.phone);
  assert.strictEqual((await call(a, "POST", "/messages", send)).status, 201);
  const wamid = "wamid.AAA.919876543210";
  const status = (s, extra) => hook(news(WABA.AAA, "messages", { statuses: [{ id: wamid, status: s, timestamp: "1790000000", recipient_id: "919876543210", ...extra }] }));
  assert.strictEqual(await hook(news(WABA.AAA, "messages", {}), "guess"), 401, "only Meta");
  for (const s of ["read", "delivered", "sent"]) assert.strictEqual(await status(s), 200);
  // a status that comes before our own record of the message
  await hook(news(WABA.AAA, "messages", { statuses: [{ id: "wamid.AAA.919876543211", status: "failed", recipient_id: "919876543211", errors: [{ title: "Not on WhatsApp" }] }] }));
  await call(a, "POST", "/messages", { ...send, phone: "9876543211" });
  const reply = news(WABA.AAA, "messages", { contacts: [{ profile: { name: "Asha" } }], messages: [{ id: "wamid.in", from: "919876543210", timestamp: "1790000001", type: "text", text: { body: "Thank you" } }] });
  assert.deepStrictEqual([await hook(reply), await hook(reply)], [200, 200]);
  const chat = async (phone, who = a) => (await call(who, "GET", `/chats/${phone}`)).json;
  const chats = { 919876543210: await chat("919876543210"), 919876543211: await chat("919876543211") };
  const of = (phone, direction) => chats[phone].messages.filter((m) => m.direction === direction).map((m) => [m.text, m.status, m.error]);
  assert.deepStrictEqual(of("919876543210", "out"), [["Hi Asha, order A-12 is ready.", "read", ""]], "a status never goes back");
  assert.deepStrictEqual(of("919876543211", "out"), [["Hi Asha, order A-12 is ready.", "failed", "Not on WhatsApp"]]);
  assert.deepStrictEqual(of("919876543210", "in"), [["Thank you", "", ""]], "a repeated webhook is one message");
  assert.deepStrictEqual([(await call(b, "GET", "/chats")).json.chats, (await call(b, "GET", "/chats/919876543210")).status], [[], 404], "and only theirs");
  assert.strictEqual(await hook(news("33333", "messages", reply.entry[0].changes[0].value)), 200, "one that is nobody's is let go");

  // ---- the chat: in their own words, for 24 hours after the customer wrote
  const say = (phone, text) => call(a, "POST", "/messages", { phone, text });
  const wrote = (m) => hook(news(WABA.AAA, "messages", { contacts: [{ profile: { name: "Ravi" } }], messages: [{ timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: "Hello" }, ...m }] }));
  assert.strictEqual(chats["919876543210"].openUntil, null);
  const before = did("/messages", "POST");
  assert.match((await say("919876543210", "Hi")).json.message, /24 hours/);
  assert.match((await say("9000000099", "Hi")).json.message, /24 hours/, "nor someone who never wrote");
  assert.strictEqual(did("/messages", "POST"), before, "Meta is not even asked");
  await wrote({ id: "wamid.now", from: "971501234567" });
  assert.strictEqual((await say("971501234567", "  ")).status, 400);
  assert.strictEqual((await say("971501234567", "x".repeat(4097))).status, 400);
  assert.strictEqual((await say("971501234567", { $ne: 1 })).status, 400);
  assert.strictEqual((await say("971501234567", " Yes, we are open ")).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body, { messaging_product: "whatsapp", recipient_type: "individual", to: "971501234567", type: "text", text: { body: "Yes, we are open" } });
  // someone who hides their number is written to by Meta's id
  await wrote({ id: "wamid.hidden", from_user_id: "IN.123abc" });
  assert.strictEqual((await say("IN.123abc", "Hi")).status, 201);
  assert.deepStrictEqual([meta.calls.at(-1).body.recipient, meta.calls.at(-1).body.to], ["IN.123abc", undefined]);
  // written on the phone, its status first
  await hook(news(WABA.AAA, "messages", { statuses: [{ id: "wamid.phone", status: "read", recipient_id: "971501234567" }] }));
  await hook(news(WABA.AAA, "smb_message_echoes", { message_echoes: [{ id: "wamid.phone", to: "971501234567", timestamp: String(Math.floor(Date.now() / 1000) + 5), type: "text", text: { body: "Sent from the phone" } }] }));
  const talk = await chat("971501234567");
  assert.deepStrictEqual(talk.messages.map((m) => [m.direction, m.text]), [["in", "Hello"], ["out", "Yes, we are open"], ["out", "Sent from the phone"]], "oldest first");
  assert.deepStrictEqual([talk.messages[2].status, talk.messages[2].byName, talk.name, Date.parse(talk.openUntil) > Date.now()], ["read", "WhatsApp app", "Ravi", true]);
  // the list: the lead's name over WhatsApp's, and nobody who only got an offer
  const made1 = await inCompany(ids.AAA, async () => {
    await Message.create({ wamid: "offer", direction: "out", phone: "919000000088", campaign: new mongoose.Types.ObjectId(), at: new Date() });
    return Lead.create({ phone: "98765 43210", businessName: "Verma", contactPerson: "Asha Verma" });
  });
  const listed = (await call(a, "GET", "/chats")).json.chats;
  assert.deepStrictEqual(listed.map((c) => c.phone).sort(), ["919876543210", "919876543211", "971501234567", "IN.123abc"]);
  assert.deepStrictEqual(listed.filter((c) => c.phone === "919876543210").map((c) => [c.name, c.text, c.direction]), [["Asha Verma", "Hi Asha, order A-12 is ready.", "out"]]);
  assert.strictEqual((await chat("919876543210")).lead, String(made1._id));
  await inCompany(ids.AAA, async () => (await Lead.deleteOne({ _id: made1._id }), await Message.deleteMany({ $or: [{ wamid: "offer" }, { phone: { $in: ["971501234567", "IN.123abc"] } }] })));

  // the address check
  const check = (word) => fetch(`${base}/hooks/whatsapp?hub.mode=subscribe&hub.verify_token=${word}&hub.challenge=42`);
  assert.strictEqual(await (await check("our-word")).text(), "42");
  assert.strictEqual((await check("guess")).status, 403);

  // ---- a new lead gets a message by itself
  const fills = [{ part: "body", name: "1", from: "name", text: "there" }, { part: "body", name: "2", from: "product", text: "your enquiry" }];
  const setting = { on: true, templateId: "70001", sources: ["website", "app"], fills };
  for (const [change, field] of [
    [{ templateId: "70009" }, "templateId"], [{ sources: [] }, "sources"], [{ sources: ["nowhere"] }, "sources"], [{ sources: "website" }, "sources"],
    [{ fills: [] }, "body.1"], [{ fills: [fills[0], { ...fills[1], from: "password" }] }, "body.2"], [{ fills: [fills[0], { ...fills[1], text: " " }] }, "body.2"],
  ]) assert.ok((await call(a, "PUT", "/welcome", { ...setting, ...change })).json.fields?.[field], JSON.stringify(change));
  const autos = async (tag = "AAA") => (await inCompany(ids[tag], () => Message.find({ auto: true }).sort({ createdAt: 1 }).lean())).map((m) => [m.phone, m.text]);
  let n = 0;
  const add = (over, tag = "AAA") => inCompany(ids[tag], async () => {
    const lead = await Lead.create({ leadId: `T-${++n}`, businessName: "Ravi Stores", contactPerson: "Ravi", phone: "+91 90000 00001", source: "website", ...over });
    await welcomeLead(lead);
    return (await Lead.findById(lead._id).lean());
  });
  await add({ phone: "9000000009" });
  assert.deepStrictEqual(await autos(), [], "nothing until it is turned on");
  assert.strictEqual((await call(a, "PUT", "/welcome", setting)).status, 200);
  assert.deepStrictEqual((await call(a, "GET", "")).json.account.welcome.sources, ["website", "app"]);

  const lead = await add({});
  assert.deepStrictEqual(await autos(), [["919000000001", "Hi Ravi, order your enquiry is ready."]]);
  assert.match(lead.activities[0].note, /sent automatically: Hi Ravi/);
  assert.deepStrictEqual([lead.stage, lead.contactAttempts, lead.firstContactAt], ["new", 0, null], "it still waits for a person's call");
  for (const [why, over] of [
    ["the same person again", { phone: "090000 00001" }], ["a source not chosen", { phone: "9000000002", source: "referral" }],
    ["asked to be left alone", { phone: "9000000002", doNotContact: true }], ["from before", { phone: "9000000002", createdAt: new Date(Date.now() - 2 * 3600000) }],
    ["no number", { phone: "" }], ["here since before it was on", { phone: "9000000009" }],
  ]) {
    await add(over);
    assert.strictEqual((await autos()).length, 1, why);
  }
  await add({ phone: "9000000003", source: "call", contactPerson: "", businessName: "9000000003" });
  assert.deepStrictEqual((await autos()).at(-1), ["919000000003", "Hi there, order your enquiry is ready."], "from the app, without a name");
  await add({ phone: "9000000004" }, "BBB");
  assert.deepStrictEqual([await autos("BBB"), (await autos()).length], [[], 2], "each client's own setting");

  // through the CRM's own form, which does not wait for it
  const post = (url, body) => fetch(`${base}/leads${url}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${a}` }, body: JSON.stringify(body) });
  assert.strictEqual((await post("", { businessName: "Form Lead", phone: "9000000005", source: "website" })).status, 201);
  for (let i = 0; i < 50 && (await autos()).length < 3; i++) await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual((await autos()).at(-1)[0], "919000000005");
  assert.strictEqual((await (await post("/import", { rows: [{ businessName: "Old list", phone: "9000000006", source: "website" }] })).json()).created, 1);
  await new Promise((r) => setTimeout(r, 300));
  assert.strictEqual((await autos()).length, 3, "not the leads of a file");

  // Meta says no: the lead and the page both say why, and the next one that goes clears it
  meta.refuse = "Add a card first";
  assert.match((await add({ phone: "9000000007" })).activities[0].note, /was not sent: Add a card first/);
  assert.strictEqual((await call(a, "GET", "")).json.account.welcome.problem, "Add a card first");
  meta.refuse = "";
  await add({ phone: "9000000008" });
  assert.strictEqual((await call(a, "GET", "")).json.account.welcome.problem, "");
  assert.match((await call(a, "DELETE", "/templates/70001")).json.message, /New leads get this template/);
  assert.strictEqual((await call(a, "PUT", "/welcome", { on: false })).status, 200);
  await add({ phone: "9000000010" });
  assert.deepStrictEqual([(await autos()).length, (await call(a, "GET", "")).json.account.welcome.fills.length], [4, 2], "off, and the rest is kept");

  // ---- what customers see on it, and whether it can send
  assert.deepStrictEqual((await call(a, "GET", `/numbers/${mine}/health`)).json, { success: true, state: "LIMITED", problems: [{ of: "PHONE_NUMBER", text: "Name not approved", fix: "" }, { of: "BUSINESS", text: "Not verified", fix: "Verify it" }] });
  const profile = (await call(a, "GET", `/numbers/${mine}/profile`)).json.profile;
  assert.deepStrictEqual([profile.about, profile.website, profile.website2, profile.email], ["Old", "https://old.test/", "", ""]);
  for (const end of ["health", "profile"]) assert.strictEqual((await call(b, "GET", `/numbers/${mine}/${end}`)).status, 404, "only their own");
  const put = async (fields, file, type = "image/png") => {
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    if (file) form.append("photo", new Blob([file], { type }), "x.png");
    const res = await fetch(`${base}/crm/whatsapp/numbers/${mine}/profile`, { method: "PUT", headers: { Authorization: `Bearer ${a}` }, body: form });
    return { status: res.status, json: await res.json() };
  };
  const saves = () => did("/whatsapp_business_profile", "POST");
  for (const [change, field] of [[{ about: "" }, "about"], [{ about: "x".repeat(140) }, "about"], [{ email: "me" }, "email"], [{ website: "javascript:alert(1)" }, "website"], [{ website2: "shop" }, "website2"], [{ vertical: "NOPE" }, "vertical"]])
    assert.ok((await put({ ...profile, ...change })).json.fields?.[field], JSON.stringify(change));
  assert.strictEqual((await put({}, "<svg/>")).status, 400, "a real picture only");
  assert.strictEqual((await put(profile)).status, 200);
  assert.strictEqual(saves(), 0, "nothing changed, nothing sent");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  assert.strictEqual((await put({ ...profile, email: "hi@a.test", website2: "a.test" }, png)).status, 200);
  assert.deepStrictEqual(meta.calls.at(-1).body, { messaging_product: "whatsapp", email: "hi@a.test", websites: ["https://old.test/", "https://a.test/"], profile_picture_handle: "4::photo" }, "only what is different");
  assert.ok(meta.calls.at(-2).body.equals(png));

  // ---- a second number, on the same account
  assert.strictEqual((await call(a, "PUT", "/welcome", setting)).status, 200);
  meta.second = true;
  assert.strictEqual((await call(a, "POST", "/connect", { code: "AAA", wabaId: WABA.AAA, phoneNumberId: "111118" })).json.ready, true);
  assert.strictEqual((await call(a, "POST", "/connect", { code: "AAA", wabaId: WABA.AAA, phoneNumberId: "111118" })).json.ready, true, "again is the same one");
  const both = (await call(a, "GET", "")).json;
  assert.deepStrictEqual([both.accounts.length, both.account.id], [2, mine], "the first stays the main one");
  const other = both.accounts[1].id;
  const sentFrom = () => meta.calls.at(-1).at;
  // an answer goes from the number they wrote to
  const wroteTo = (number, id) => hook(news(WABA.AAA, "messages", { metadata: { phone_number_id: number }, messages: [{ id, from: "919111111111", timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: "Hello" } }] }));
  await wroteTo("111118", "wamid.second");
  assert.strictEqual((await say("919111111111", "Hi")).status, 201);
  assert.strictEqual(sentFrom(), "111118/messages");
  await call(a, "POST", "/messages", { ...send, phone: "919111111111" });
  assert.strictEqual(sentFrom(), "111118/messages", "a template too, in that chat");
  await call(a, "POST", "/messages", send);
  assert.strictEqual(sentFrom(), "111119/messages", "a new one from the main number");
  assert.ok((await chat("919111111111")).number);
  // another main one: the automatic message goes along
  for (const [who, id, status] of [[b, other, 404], [a, "x", 404], [a, other, 200]]) assert.strictEqual((await call(who, "PUT", `/numbers/${id}/main`)).status, status);
  const now = (await call(a, "GET", "")).json;
  assert.deepStrictEqual([now.account.id, now.account.welcome.on], [other, true]);
  await add({ phone: "9000000011" });
  assert.ok(meta.calls.some((c) => c.at === "111118/messages" && c.body.to === "919000000011"));
  // it leaves: the first is the main one again, still heard from, and its chat waits for a template
  assert.strictEqual((await call(b, "DELETE", `/numbers/${other}`)).status, 404);
  assert.strictEqual((await call(a, "DELETE", `/numbers/${other}`)).status, 200);
  assert.strictEqual(did("/subscribed_apps", "DELETE"), 0);
  const left = (await call(a, "GET", "")).json;
  assert.deepStrictEqual([left.accounts.map((x) => x.id), left.account.welcome.on], [[mine], true]);
  assert.match((await say("919111111111", "Hi")).json.message, /no longer connected/);
  assert.strictEqual((await chat("919111111111")).openUntil, null);
  await inCompany(ids.AAA, () => Message.deleteMany({ phone: { $in: ["919111111111", "919000000011"] } }));
  // from when there could be one only
  await Account.collection.createIndex({ company: 1 }, { unique: true, name: "one_per_company" });
  await allowMoreNumbers();
  await allowMoreNumbers();
  assert.ok(!(await Account.collection.indexes()).some((i) => i.name === "one_per_company"));

  // ---- the Meta wallet: what they wrote, less what Meta charged after
  const wallet = async (who = a) => (await call(who, "GET", "/wallet")).json;
  assert.strictEqual((await wallet()).left, null, "no amount until they write one");
  for (const amount of [undefined, "500", -1, null, { $ne: 1 }, 1e9]) assert.strictEqual((await call(a, "PUT", "/wallet", { amount })).status, 400, JSON.stringify(amount));
  assert.deepStrictEqual([(await call(a, "PUT", "/wallet", { amount: 500.5 })).json.left, (await wallet(b)).left], [500, null], "each client's own");
  const charged = (id, status, pricing, { to = "919333333333", later = 60 } = {}) =>
    hook(news(WABA.AAA, "messages", { statuses: [{ id, status, recipient_id: to, timestamp: String(Math.floor(Date.now() / 1000) + later), pricing }] }));
  const offer = { type: "regular", category: "marketing" };
  await charged("w1", "sent", offer);
  assert.strictEqual((await wallet()).spent, 0, "sent is not charged");
  for (const s of ["delivered", "read", "delivered"]) await charged("w1", s, offer);
  assert.deepStrictEqual([(await wallet()).spent, (await wallet()).messages], [1.02, 1], "0.8631 and GST, once");
  await charged("w2", "read", { type: "regular", category: "utility" }); // its delivered never came
  await charged("w3", "delivered", { type: "free_customer_service", category: "service" });
  await charged("w4", "delivered", offer, { later: -3600 }); // before they wrote the balance
  await charged("w5", "delivered", offer, { to: "971501234567" });
  const { left: rest, low, spent, messages: paid, unpriced } = await wallet();
  assert.deepStrictEqual([rest, low, spent, paid, unpriced], [499, false, 1.15, 3, 1]);
  await call(a, "PUT", "/wallet", { amount: 1 });
  assert.deepStrictEqual([(await wallet()).left, (await wallet()).low], [0, true], "never under nothing");
  await inCompany(ids.AAA, () => Message.deleteMany({ wamid: /^w\d$/ }));

  // ---- leaving
  await hook(news("77777", "account_update", { event: "PARTNER_REMOVED", waba_info: { waba_id: WABA.BBB } }));
  assert.strictEqual((await call(b, "GET", "/templates")).status, 400, "removed on Meta's side");
  meta.dead = true;
  assert.match((await call(a, "GET", "/templates")).json.message, /Connect it again/);
  assert.strictEqual((await call(a, "GET", "")).json.account.lost, true);
  meta.dead = false;
  assert.strictEqual((await call(a, "GET", "")).json.account.lost, false, "back when Meta lets us in");
  assert.strictEqual((await call(a, "DELETE", `/numbers/${mine}`)).status, 200);
  assert.strictEqual(did("/subscribed_apps", "DELETE"), 1);
  assert.strictEqual((await call(a, "GET", "")).json.account, null);
  assert.strictEqual(await acrossCompanies(() => Account.countDocuments()), 1, "the other client's stays");
  assert.strictEqual(await inCompany(ids.AAA, () => Message.countDocuments()), 7, "and so do the messages");
  server.close();
  console.log("WhatsApp for clients: all checks passed");
};

(async () => {
  const mongo = await startMongo();
  let code = 0;
  try {
    await mongoose.connect(mongo.uri, { serverSelectionTimeoutMS: 20000 });
    await main();
  } catch (err) {
    console.error(err);
    code = 1;
  }
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(code);
})();

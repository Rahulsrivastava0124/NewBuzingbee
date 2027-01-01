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
const Campaign = require("../models/WhatsAppCampaign");
const Message = require("../models/WhatsAppMessage");
const { inCompany, acrossCompanies } = require("../utils/tenant");
const { allowMoreNumbers } = require("../utils/setUpHome");
const { welcomeLead, runFollowUps } = require("../services/whatsappSend");
const { readTemplate, readChange, samplesOf, mediasOf, fillTemplate, view, readyView, readReady } = require("../services/whatsappTemplates");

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
// a photo, video or PDF on top, and a code to copy
const jpg = { mimetype: "image/jpeg", size: 10 };
const withPhoto = readTemplate({ ...form, category: "MARKETING", headerType: "IMAGE", header: "not used", buttons: [{ type: "COPY_CODE", code: "NEW10" }, ...form.buttons] }, [jpg]).value;
samplesOf(withPhoto)[0].push("4::photo");
assert.deepStrictEqual(withPhoto.components[0], { type: "HEADER", format: "IMAGE", example: { header_handle: ["4::photo"] } });
assert.deepStrictEqual(withPhoto.components.at(-1).buttons.map((b) => b.type), ["QUICK_REPLY", "COPY_CODE", "URL"]);
const many = (type, n) => ({ category: "MARKETING", buttons: Array.from({ length: n }, () => ({ type, text: "Go", url: "https://a.test", phone: "9876543210", code: "A1" })) });
for (const [change, field, file] of [
  [{ headerType: "IMAGE" }, "file"], [{ headerType: "VIDEO" }, "file", jpg], [{ headerType: "IMAGE" }, "file", { ...jpg, size: 5 * 1024 * 1024 + 1 }],
  [many("URL", 3), "buttons"], [many("PHONE_NUMBER", 2), "buttons"], [many("COPY_CODE", 2), "buttons"], [many("QUICK_REPLY", 11), "buttons"],
  [{ buttons: [{ type: "COPY_CODE", code: "NEW10" }] }, "buttons"], [{ ...many("COPY_CODE", 1), buttons: [{ type: "COPY_CODE", code: "NEW 10" }] }, "button0"],
]) assert.ok(readTemplate({ ...form, ...change }, [file]).fields?.[field], JSON.stringify(change));
assert.ok(readTemplate({ ...form, ...many("QUICK_REPLY", 10), headerType: "toString" }).value, "ten are fine, and a word that is no kind of file is none");
const PHOTO = "https://scontent.whatsapp.net/v/photo.jpg?sign=1";
const photo = { ...withPhoto, id: "70003", status: "APPROVED", components: [{ type: "HEADER", format: "IMAGE", example: { header_handle: [PHOTO] } }, ...withPhoto.components.slice(1)] };
assert.deepStrictEqual([view(photo).cannotSend, view(photo).media, view(photo).examples], ["", { type: "IMAGE", url: PHOTO }, ["Asha", "A-12"]]);
const filled = fillTemplate(photo, { body: { 1: "Asha", 2: "A-12" } }, ["555"]);
assert.strictEqual(filled.text, "[image] Hi Asha, order A-12 is ready.");
assert.deepStrictEqual(filled.template.components[0], { type: "header", parameters: [{ type: "image", image: { id: "555" } }] });
assert.deepStrictEqual(filled.template.components.at(-1), { type: "button", sub_type: "copy_code", index: 1, parameters: [{ type: "coupon_code", coupon_code: "NEW10" }] }, "its place among all the buttons");

// cards to swipe: every one built the same
const cardOf = (text, body = "Nice") => ({ body, buttons: [{ type: "URL", text, url: "https://a.test/x" }] });
const swipe = { ...form, category: "MARKETING", kind: "CAROUSEL", headerType: "IMAGE", cards: [cardOf("Buy"), cardOf("Look")] };
const swiped = readTemplate(swipe, [jpg, jpg]).value;
assert.deepStrictEqual(swiped.components.map((c) => c.type), ["BODY", "CAROUSEL"]);
samplesOf(swiped).forEach((handle, i) => handle.push(`4::${i}`));
assert.deepStrictEqual(swiped.components[1].cards[1].components, [
  { type: "HEADER", format: "IMAGE", example: { header_handle: ["4::1"] } }, { type: "BODY", text: "Nice" }, { type: "BUTTONS", buttons: [{ type: "URL", text: "Look", url: "https://a.test/x" }] },
]);
for (const [change, field, pics = [jpg, jpg]] of [
  [{ cards: [cardOf("Buy")] }, "cards"], [{ cards: Array(11).fill(cardOf("Buy")) }, "cards"], [{}, "card1.file", [jpg]], [{ cards: [cardOf("Buy"), cardOf("Look", "")] }, "card1.body"],
  [{ cards: [cardOf("Buy"), cardOf("Look", "x".repeat(161))] }, "card1.body"], [{ cards: [cardOf("Buy"), cardOf("Hi {{1}}", "Hi {{1}}")] }, "card1.body"], [{ cards: [cardOf("Buy"), cardOf("x".repeat(26))] }, "card1.button0"],
  [{ cards: [cardOf("Buy"), { body: "Nice", buttons: [{ type: "QUICK_REPLY", text: "Look" }] }] }, "cards"], [{ cards: [{ body: "" }, { body: "" }] }, "cards"], [{ category: "UTILITY" }, "category"], [{ cards: "no" }, "cards"],
]) assert.ok(readTemplate({ ...swipe, ...change }, pics).fields?.[field], JSON.stringify(change));
const swipeable = { ...swiped, id: "70005", status: "APPROVED", components: [swiped.components[0], { type: "CAROUSEL", cards: swiped.components[1].cards.map((c) => ({ components: [{ type: "HEADER", format: "IMAGE", example: { header_handle: [PHOTO] } }, ...c.components.slice(1)] })) }] };
assert.strictEqual(mediasOf(swipeable).length, 2);
assert.deepStrictEqual([view(swipeable).kind, view(swipeable).cannotSend, view(swipeable).cards.length], ["CAROUSEL", "", 2]);
const swipeSent = fillTemplate(swipeable, { body: { 1: "Asha", 2: "A-12" } }, ["5", "6"]);
assert.deepStrictEqual(swipeSent.template.components.at(-1), { type: "carousel", cards: ["5", "6"].map((id, n) => ({ card_index: n, components: [{ type: "header", parameters: [{ type: "image", image: { id } }] }] })) });
assert.strictEqual(swipeSent.text, "[carousel] Hi Asha, order A-12 is ready.");
// their catalogue
const shop = readTemplate({ ...form, category: "MARKETING", kind: "CATALOG", body: "See our shop" }).value;
assert.deepStrictEqual(shop.components, [{ type: "BODY", text: "See our shop" }, { type: "BUTTONS", buttons: [{ type: "CATALOG", text: "View catalog" }] }]);
assert.deepStrictEqual(fillTemplate({ ...shop, status: "APPROVED" }).template.components, [{ type: "button", sub_type: "CATALOG", index: 0 }]);
// a passcode: Meta's words, by hand only, the code in the words and in the button
const code = readTemplate({ name: "otp", category: "AUTHENTICATION", kind: "CODE", language: "en", expires: 10, validity: 300 }).value;
assert.deepStrictEqual(code, { name: "otp", category: "AUTHENTICATION", language: "en", message_send_ttl_seconds: 300, components: [
  { type: "BODY", add_security_recommendation: true }, { type: "FOOTER", code_expiration_minutes: 10 }, { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE" }] },
] });
for (const [change, field] of [[{ expires: 91 }, "expires"], [{ validity: 901 }, "validity"], [{ kind: "" }, "category"]]) assert.ok(readTemplate({ name: "otp", category: "AUTHENTICATION", kind: "CODE", language: "en", ...change }).fields?.[field], JSON.stringify(change));
const codeAt = { id: "70006", name: "otp", language: "en", category: "AUTHENTICATION", status: "APPROVED", components: [{ type: "BODY", text: "*{{1}}* is your verification code." }, { type: "BUTTONS", buttons: [{ type: "URL", text: "Copy code", url: "https://www.whatsapp.com/otp/code/?code=otp{{1}}", example: ["x"] }] }] };
assert.ok(!view(codeAt).cannotSend && view(codeAt).cannotSendAlone);
assert.deepStrictEqual(fillTemplate(codeAt, { body: { 1: "482913" } }).template.components, [
  { type: "body", parameters: [{ type: "text", text: "482913" }] }, { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "482913" }] },
]);
assert.ok(fillTemplate(codeAt, { body: { 1: "1".repeat(16) } }).error);
// how long Meta keeps trying, and their number asked for
assert.strictEqual(readTemplate({ ...form, validity: 600 }).value.message_send_ttl_seconds, 600);
assert.ok(readTemplate({ ...form, validity: 43201 }).fields.validity && readTemplate({ ...form, category: "MARKETING", validity: 600 }).fields.validity);
assert.deepStrictEqual(readTemplate({ ...form, buttons: [{ type: "REQUEST_CONTACT_INFO", text: "x" }] }).value.components.at(-1).buttons, [{ type: "REQUEST_CONTACT_INFO" }]);
assert.deepStrictEqual(view({ ...approved, components: [{ type: "BODY", text: "Hi {{1}}.", example: { body_text: "Asha" } }] }).examples, ["Asha"], "one example can come as a word");
// our ready ones: each is a form that goes through once its website, phone and code are written
const ready = async () => {
  const { STARTERS, TOPIC } = await import("../../CRM/src/pages/whatsapp/starters.js");
  for (const { topic, form: f } of STARTERS) {
    const { fields } = readTemplate({ ...f, buttons: f.buttons.map((b) => ({ ...b, url: "https://a.test", phone: "9876543210", code: "NEW20" })) });
    assert.ok(!fields && TOPIC[topic], `${f.name} ${f.language}: ${JSON.stringify(fields)}`);
    assert.strictEqual(f.examples.length, new Set(f.body.match(/\{\{\d+\}\}/g)).size, `${f.name} ${f.language}: a sample for each blank`);
  }
};
// Meta's ready ones
const lib = { id: "9", name: "low_balance", language: "en_US", category: "UTILITY", body: "Hi {{1}}.", body_params: ["Jim"], buttons: [{ type: "URL", text: "Pay", url: "https://www.example.com/" }] };
assert.deepStrictEqual(readyView([lib, { ...lib, buttons: [{ type: "FLOW" }] }, { ...lib, category: "AUTHENTICATION" }]).map((t) => [t.name, t.examples]), [["low_balance", ["Jim"]]]);
assert.deepStrictEqual(readReady({ name: "My Low", ready: "low_balance", language: "en_US", buttons: [{ type: "URL", url: "https://a.test/p" }, { type: "PHONE_NUMBER", phone: "9876543210" }] }).value, {
  name: "my_low", language: "en_US", category: "UTILITY", library_template_name: "low_balance", library_template_button_inputs: [{ type: "URL", url: { base_url: "https://a.test/p" } }, { type: "PHONE_NUMBER", phone_number: "+919876543210" }],
});
assert.ok(readReady({ name: "x", ready: "../x", language: "en_US" }).fields.ready && readReady({ name: "x", ready: "low", language: "en_US", buttons: [{ type: "URL", url: "no" }] }).fields.button0);

const named = { ...approved, parameter_format: "NAMED", components: [{ type: "BODY", text: "Hi {{first_name}}." }] };
assert.deepStrictEqual(fillTemplate(named, { body: { first_name: "Asha" } }).template.components[0].parameters, [{ type: "text", parameter_name: "first_name", text: "Asha" }]);

// changing one: not while Meta checks it, and not one the form would lose something of
const why = (t) => view(t).cannotEdit;
for (const t of [approved, photo, swipeable, codeAt, { ...shop, status: "PAUSED" }, { ...approved, status: "REJECTED" }]) assert.strictEqual(why(t), "", t.name);
for (const status of ["PENDING", "IN_APPEAL", "DISABLED"]) assert.ok(why({ ...approved, status }), status);
const lost = [
  { parameter_format: "NAMED" }, { language: "fr" }, { components: [...approved.components, { type: "LIMITED_TIME_OFFER" }] }, { components: [{ type: "HEADER", format: "TEXT", text: "Hi {{1}}" }, ...approved.components] },
  { components: [approved.components[0], { type: "BUTTONS", buttons: [{ type: "URL", text: "Go", url: "https://a.test/{{1}}" }] }] }, { components: [approved.components[0], { type: "BUTTONS", buttons: [{ type: "FLOW", text: "Go" }] }] },
];
for (const change of lost) assert.match(why({ ...approved, ...change }), /WhatsApp Manager/, JSON.stringify(change));
assert.match(why({ ...codeAt, components: [codeAt.components[0], { type: "BUTTONS", buttons: [{ type: "URL", text: "Autofill", url: "https://www.whatsapp.com/otp/code/?otp_type=ONE_TAP&code=otp{{1}}" }] }] }), /WhatsApp Manager/);
// its name and language stay, and an approved one's category
const other = { ...form, name: "other", language: "hi", category: "MARKETING" };
assert.deepStrictEqual(readChange(approved, other), { body: { components: made.components }, blanks: false });
assert.strictEqual(readChange({ ...approved, status: "REJECTED" }, other).body.category, "MARKETING");
assert.ok(readChange(approved, { ...form, body: "Hi {{1}}, it is ready." , examples: ["Asha"] }).blanks);
assert.ok(readChange(approved, { ...form, body: "" }).fields.body);
// a time to send it in, taken off again
assert.deepStrictEqual([600, 0].map((validity) => readChange({ ...approved, message_send_ttl_seconds: 300 }, { ...form, validity }).body.message_send_ttl_seconds), [600, -1]);

// ---- Meta's stand-in: each client's key opens only that client's account
const WABA = { AAA: "11111", BBB: "22222", CCC: "44444" };
const meta = { profile: { about: "Old", websites: ["https://old.test/"], vertical: "RETAIL", profile_picture_url: "https://pps.whatsapp.net/a.jpg" }, calls: [], second: false, pin: null, dead: false, onApp: false, refuse: "", noPhoto: false, photoReads: 0 };
const realFetch = global.fetch;
global.fetch = async (url, options = {}) => {
  if (String(url) === PHOTO) return meta.noPhoto ? new Response("", { status: 404 }) : (meta.photoReads += 1, new Response(Buffer.from("photo"), { headers: { "Content-Type": "image/jpeg" } }));
  if (String(url).startsWith("https://lookaside.fbsbx.com/")) return options.headers?.Authorization ? new Response("%PDF-1.4 made up", { headers: { "content-type": "application/pdf" } }) : new Response("", { status: 401 });
  if (!String(url).startsWith("https://graph.facebook.com/")) return realFetch(url, options);
  const u = new URL(url);
  const at = u.pathname.replace("/v27.0/", "");
  const method = options.method || "GET";
  const body = Buffer.isBuffer(options.body) || options.body instanceof FormData ? options.body : options.body ? JSON.parse(options.body) : undefined;
  const no = (code, message) => Response.json({ error: { code, message } }, { status: 400 });
  meta.calls.push({ at, method, body, params: Object.fromEntries(u.searchParams) });
  if (at === "oauth/access_token") return u.searchParams.get("client_secret") === "app-secret" && WABA[u.searchParams.get("code")] ? Response.json({ access_token: `key-${u.searchParams.get("code")}` }) : no(100, "bad code");
  if (meta.dead) return no(190, "Key ended");
  // a photo or PDF of a chat: Meta says where it is, and gives it only with the key
  if (at === "77700" || at === "77701") return Response.json({ url: `https://lookaside.fbsbx.com/${at}`, file_size: at === "77701" ? 17 * 1024 * 1024 : 20 });
  if (at === "1/uploads") return Response.json({ id: "upload:9" });
  if (at === "upload:9") return options.headers.file_offset === "0" ? Response.json({ h: "4::photo" }) : no(100, "no offset");
  if (at === "message_template_library") return Response.json({ data: [lib] });
  const tag = String(options.headers?.Authorization || "").replace("Bearer key-", "");
  if (method === "POST" && at === (tag === "CCC" ? "80001" : "70001")) return Response.json({ success: true });
  if (method === "POST" && at === "70003") return Response.json({ success: true });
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
  if (at.endsWith("/message_templates")) return Response.json(method === "GET" ? { data: [{ ...approved, status: meta.status || "APPROVED", ...(tag === "CCC" && { id: "80001" }), name: `${tag}_SECRET` }, ...(meta.withPhoto ? [photo] : [])] } : { id: "70002", status: "PENDING", success: true });
  if (at.endsWith("/media")) return body.get("messaging_product") === "whatsapp" && ["image/jpeg", "application/pdf"].includes(body.get("file").type) ? Response.json({ id: "555" }) : no(100, "bad file");
  if (at.endsWith("/messages") && meta.refuse) return no(131000, meta.refuse);
  if (at.endsWith("/messages")) return Response.json({ messages: [{ id: `wamid.${tag}.${body.to}${body.image ? ".photo" : body.document ? ".pdf" : body.interactive ? `.${body.interactive.type}` : ""}` }] });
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
  await ready();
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
  assert.deepStrictEqual([half.name, half.photo], ["AAA Traders", "https://pps.whatsapp.net/a.jpg"], "its name and photo show before that");
  assert.strictEqual((await call(a, "POST", "/messages", { templateId: "70001", phone: "9876543210", body: { 1: "a", 2: "b" } })).status, 400, "not before it is ready");
  assert.strictEqual((await call(a, "POST", "/finish", { id: half.id, pin: "12" })).status, 400);
  for (const id of [undefined, "x", { $ne: 1 }]) assert.strictEqual((await call(a, "POST", "/finish", { id, pin: "123456" })).status, 404);
  assert.strictEqual((await call(a, "POST", "/finish", { id: half.id, pin: "123456" })).json.ready, true);
  meta.pin = null;
  const joined = await call(a, "GET", "");
  const mine = joined.json.account.id;
  assert.deepStrictEqual([joined.json.account.ready, joined.json.account.name, joined.json.account.photo, joined.json.account.quality], [true, "AAA Traders", "https://pps.whatsapp.net/a.jpg", "GREEN"]);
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

  // ---- a template with a photo on top: made from a form with the file, sent with Meta's copy of it
  const makeWith = (template, ...photos) => formWith("POST", "/templates", template, photos);
  const formWith = async (method, to, template, photos) => {
    const data = new FormData();
    data.append("template", typeof template === "string" ? template : JSON.stringify(template));
    for (const bytes of photos) data.append("files", new Blob([bytes], { type: "image/jpeg" }), "a.jpg");
    const res = await fetch(`${base}/crm/whatsapp${to}`, { method, headers: { Authorization: `Bearer ${a}` }, body: data });
    return { status: res.status, json: await res.json() };
  };
  const picture = { ...form, headerType: "IMAGE" };
  const isJpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
  assert.ok((await makeWith(picture, Buffer.from("<script>not a photo</script>"))).json.fields.file, "looked at, not believed");
  assert.ok((await makeWith(picture)).json.fields.file);
  assert.ok((await makeWith(picture, Buffer.alloc(16 * 1024 * 1024 + 1))).json.message.includes("16 MB"));
  for (const bad of ["{", "null"]) assert.strictEqual((await makeWith(bad)).status, 400);
  assert.strictEqual((await makeWith(picture, isJpg)).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.components[0].example, { header_handle: ["4::photo"] });
  // the form looked at before its last step, without the files; then cards, each with its own photo
  const look = (body) => call(a, "POST", "/templates/check", body);
  const calls = meta.calls.length;
  assert.strictEqual((await look({ ...swipe, files: [jpg, jpg] })).status, 200);
  assert.ok((await look({ ...swipe, files: [jpg, null] })).json.fields["card1.file"]);
  assert.ok((await look({ ...form, numberId: "x" })).json.fields.numberId);
  assert.strictEqual(meta.calls.length, calls, "Meta is not asked");
  assert.strictEqual((await makeWith(swipe, isJpg, isJpg)).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.components[1].cards.map((c) => c.components[0].example.header_handle), [["4::photo"], ["4::photo"]]);
  // Meta's own ready ones
  assert.deepStrictEqual((await call(a, "GET", "/library?language=en_US")).json.templates.map((t) => t.name), ["low_balance"]);
  assert.deepStrictEqual(meta.calls.at(-1).params, { limit: "100", language: "en_US" });
  assert.strictEqual((await call(a, "POST", "/library", { name: "mine", ready: "low_balance", language: "en_US", buttons: [{ type: "URL", url: "https://a.test" }] })).status, 201);
  assert.strictEqual(meta.calls.at(-1).body.library_template_name, "low_balance");
  // a number they shared on being asked
  await hook(news(WABA.AAA, "messages", { messages: [{ id: "wamid.shared", from_user_id: "IN.77", timestamp: "1790000002", type: "contacts", contacts: [{ origin: "contact_request", phones: [{ phone: "+919876500077" }] }] }] }));
  assert.strictEqual((await chat("IN.77")).messages[0].text, "[contacts] +919876500077");
  await inCompany(ids.AAA, () => Message.deleteMany({ phone: "IN.77" }));
  meta.withPhoto = true;
  const sendPhoto = (phone) => call(a, "POST", "/messages", { ...send, templateId: "70003", phone });
  const sentBefore = did("/messages", "POST");
  meta.noPhoto = true;
  assert.match((await sendPhoto("9876500001")).json.message, /could not be read/);
  assert.strictEqual(did("/messages", "POST"), sentBefore, "not without its photo");
  meta.noPhoto = false;
  for (const phone of ["9876500001", "9876500002"]) assert.strictEqual((await sendPhoto(phone)).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.template.components[0].parameters, [{ type: "image", image: { id: "555" } }]);
  assert.deepStrictEqual([meta.photoReads, did("/media", "POST")], [1, 1], "the photo goes up once for both");
  assert.strictEqual((await chat("919876500001")).messages[0].text, "[image] Hi Asha, order A-12 is ready.");
  // changed: its own photo stays, or another takes its place
  const change = (kept, ...photos) => formWith("PUT", "/templates/70003", { ...picture, category: "MARKETING", body: "Hi {{1}}, order {{2}} is here.", kept }, photos);
  const reads = meta.photoReads;
  for (const [n, kept, ...photos] of [[1, [0]], [1, [null], isJpg]]) {
    assert.strictEqual((await change(kept, ...photos)).status, 200);
    assert.strictEqual(meta.photoReads, reads + n);
    const { at, body } = meta.calls.at(-1);
    assert.deepStrictEqual([at, Object.keys(body), body.components[0].example, body.components[1].text], ["70003", ["components"], { header_handle: ["4::photo"] }, "Hi {{1}}, order {{2}} is here."]);
  }
  for (const kept of [[], [5], [null], "no"]) assert.ok((await change(kept)).json.fields.file, JSON.stringify(kept));
  meta.withPhoto = false;
  const edit = (who, id, more) => call(who, "PUT", `/templates/${id}`, { ...form, ...more });
  assert.strictEqual((await edit(a, "70001")).status, 200);
  assert.ok((await edit(a, "70001", { body: "" })).json.fields.body);
  assert.deepStrictEqual([(await edit(a, "70009")).status, (await edit(a, "x")).status], [404, 404]);
  const asked = meta.calls.filter((c) => c.method === "POST").length;
  meta.status = "PENDING";
  assert.match((await edit(a, "70001")).json.message, /Meta is checking it/);
  meta.status = "";
  await inCompany(ids.AAA, () => Campaign.create({ name: "c", template: { id: "70001" }, status: "scheduled" }));
  assert.match((await edit(a, "70001")).json.message, /A campaign is using/);
  await inCompany(ids.AAA, () => Campaign.deleteMany({}));
  assert.strictEqual(meta.calls.filter((c) => c.method === "POST").length, asked, "Meta is not told");
  await inCompany(ids.AAA, () => Message.deleteMany({ phone: /^9198765000/ }));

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
  // ---- a photo or PDF in the chat
  const attach = async (phone, bytes, name, text = "") => {
    const data = new FormData();
    data.append("phone", phone);
    data.append("text", text);
    data.append("file", new Blob([bytes]), name);
    const res = await fetch(`${base}/crm/whatsapp/messages`, { method: "POST", headers: { Authorization: `Bearer ${a}` }, body: data });
    return { status: res.status, json: await res.json() };
  };
  const pdf = Buffer.from("%PDF-1.4 ours");
  assert.match((await attach("971501234567", Buffer.from("<script>"), "a.pdf")).json.message, /JPG or PNG/, "looked at, not believed");
  assert.match((await attach("971501234567", Buffer.concat([isJpg, Buffer.alloc(5 * 1024 * 1024)]), "a.jpg")).json.message, /5 MB/);
  assert.match((await attach("9000000099", pdf, "a.pdf")).json.message, /24 hours/);
  assert.strictEqual((await attach("971501234567", pdf, "रेट list.pdf", " Our rates ")).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.document, { id: "555", caption: "Our rates", filename: "रेट list.pdf" });
  assert.strictEqual((await attach("971501234567", isJpg, "shop.jpg")).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.image, { id: "555" });
  await wrote({ id: "wamid.doc", from: "971501234567", type: "document", text: undefined, document: { id: "77700", mime_type: "application/pdf", filename: "order.pdf", caption: "My order" } });
  await wrote({ id: "wamid.big", from: "971501234567", type: "document", text: undefined, document: { id: "77701", mime_type: "application/pdf", filename: "big.pdf" } });
  const withFiles = (await chat("971501234567")).messages.filter((m) => m.file);
  assert.deepStrictEqual(withFiles.map((m) => [m.direction, m.text, m.file.name]).sort(), [["in", "[document]", "big.pdf"], ["in", "[document] My order", "order.pdf"], ["out", "[document] Our rates", "रेट list.pdf"], ["out", "[image]", "shop.jpg"]].sort());
  assert.deepStrictEqual(Object.keys(withFiles[0].file).sort(), ["mime", "name"], "neither Meta's id nor our key goes out");
  const get = (id, who = a) => fetch(`${base}/crm/whatsapp/messages/${id}/file`, { headers: { Authorization: `Bearer ${who}` } });
  const idOf = (name) => withFiles.find((m) => m.file.name === name).id;
  const got = await get(idOf("order.pdf"));
  assert.deepStrictEqual([got.status, got.headers.get("content-type"), got.headers.get("x-content-type-options"), await got.text()], [200, "application/pdf", "nosniff", "%PDF-1.4 made up"]);
  assert.match((await (await get(idOf("big.pdf"))).json()).message, /16 MB/);
  assert.strictEqual((await get(idOf("order.pdf"), b)).status, 404, "and only theirs");
  assert.strictEqual((await get("nope")).status, 404);
  await inCompany(ids.AAA, () => Message.deleteMany({ phone: "971501234567", file: { $exists: true }, "file.mediaId": { $exists: true } }));

  // ---- answers to press
  const choose = (options, text = "Which day suits you?") => call(a, "POST", "/messages", { phone: "971501234567", text, options });
  for (const bad of [[], ["a", "A"], ["x".repeat(21)], [""], Array.from({ length: 11 }, (_, i) => `n${i}`), "Today"]) assert.strictEqual((await choose(bad)).status, 400, JSON.stringify(bad));
  assert.strictEqual((await choose(["Today"], " ")).status, 400);
  assert.strictEqual((await choose(["Today", "Tomorrow"])).status, 201);
  assert.deepStrictEqual(meta.calls.at(-1).body.interactive.action.buttons.map((b) => b.reply.title), ["Today", "Tomorrow"]);
  assert.strictEqual((await choose(["Mon", "Tue", "Wed", "Thu"])).status, 201);
  assert.deepStrictEqual([meta.calls.at(-1).body.interactive.type, meta.calls.at(-1).body.interactive.action.sections[0].rows.length], ["list", 4]);
  assert.deepStrictEqual((await chat("971501234567")).messages.filter((m) => m.options).map((m) => m.options.length).sort(), [2, 4]);
  await inCompany(ids.AAA, () => Message.deleteMany({ phone: "971501234567", options: { $exists: true } }));

  // ---- what it cost, day by day in India
  await inCompany(ids.AAA, () => Message.create([
    { wamid: "spend.1", direction: "out", phone: "919000000090", status: "read", at: new Date("2025-03-01T20:00:00Z"), chargedAt: new Date(), cost: 1.02 },
    { wamid: "spend.2", direction: "out", phone: "919000000090", status: "sent", at: new Date("2025-03-02T10:00:00Z") },
    { wamid: "spend.3", direction: "out", phone: "441234567890", status: "delivered", at: new Date("2025-03-02T11:00:00Z"), chargedAt: new Date(), cost: null },
    { wamid: "spend.4", direction: "out", phone: "919000000090", status: "failed", at: new Date("2025-03-02T12:00:00Z") },
    { wamid: "spend.5", direction: "out", phone: "919000000090", status: "read", at: new Date("2025-03-31T20:00:00Z"), chargedAt: new Date(), cost: 5 },
  ]));
  const spend = (await call(a, "GET", "/spend?month=2025-03")).json;
  assert.deepStrictEqual(spend.days, [{ day: "2025-03-02", sent: 3, charged: 2, unpriced: 1, spent: 1.02, campaigns: 0 }]);
  assert.strictEqual(spend.total.spent, 1.02, "half past one at night in India is the next month");
  assert.strictEqual((await call(b, "GET", "/spend?month=2025-03")).json.days.length, 0, "only their own");
  assert.match((await call(a, "GET", "/spend?month=x")).json.month, /^\d{4}-\d\d$/);
  await inCompany(ids.AAA, () => Message.deleteMany({ wamid: /^spend\./ }));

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
  assert.match((await call(a, "DELETE", "/templates/70001")).json.message, /goes to leads by itself/);
  assert.match((await edit(a, "70001", { body: "Hi {{1}}, it is ready.", examples: ["Asha"] })).json.fields.body, /Keep the same blanks/);
  assert.strictEqual((await edit(a, "70001", { body: "Hello {{1}}, order {{2}} is ready." })).status, 200);
  assert.strictEqual((await call(a, "PUT", "/welcome", { on: false })).status, 200);

  // ---- the follow-up message: at the follow-up's time, once, 9 am to 8 pm
  const noon = new Date();
  noon.setUTCHours(6, 30, 0, 0); // 12:00 in India
  noon.setUTCDate(noon.getUTCDate() + 2);
  const later = (h) => new Date(noon.getTime() + h * 3600000);
  const followSetting = { on: true, templateId: setting.templateId, fills: [{ part: "body", name: "1", from: "name", text: "there" }, { part: "body", name: "2", from: "text", text: "your" }] };
  assert.strictEqual((await call(a, "PUT", "/follow-up", followSetting)).status, 200);
  const follows = async () => (await inCompany(ids.AAA, () => Message.find({ follow: true }).lean())).map((m) => m.phone).sort();
  const dueAt = (phone, over = {}) => inCompany(ids.AAA, () => Lead.create({ leadId: `F-${++n}`, businessName: "Due", contactPerson: "Due", phone, source: "website", nextFollowUpAt: later(-1), ...over }));
  const dueFirst = await dueAt("9000000021");
  await dueAt("9000000021"); // the same person twice
  await dueAt("9000000022", { nextFollowUpAt: later(1) });
  await dueAt("9000000023", { nextFollowUpAt: later(-30) });
  await dueAt("9000000024", { doNotContact: true });
  await dueAt("9000000025", { createdAt: later(-1) }); // due the moment it came
  await runFollowUps(later(11));
  assert.deepStrictEqual(await follows(), [], "not at night");
  await runFollowUps(noon);
  await runFollowUps(later(0.1));
  assert.deepStrictEqual(await follows(), ["919000000021"]);
  assert.match((await inCompany(ids.AAA, () => Lead.findById(dueFirst._id).lean())).activities[0].note, /follow-up message sent automatically/);
  assert.strictEqual((await call(a, "PUT", "/follow-up", { on: false })).status, 200);
  await dueAt("9000000026");
  await runFollowUps(noon);
  assert.strictEqual((await follows()).length, 1, "off");
  await inCompany(ids.AAA, () => Message.deleteMany({ follow: true }));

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
  // a second number, on another account: its templates are its own
  assert.strictEqual((await call(a, "POST", "/connect", { code: "CCC", wabaId: WABA.CCC, phoneNumberId: "444449" })).json.ready, true);
  const third = (await call(a, "GET", "")).json.accounts[1].id;
  const ofBoth = (await call(a, "GET", "/templates")).json;
  assert.deepStrictEqual(ofBoth.templates.map((t) => [t.id, t.numberId, t.main, t.phones.length]), [["70001", mine, true, 1], ["80001", third, false, 1]]);
  const madeOn = async (who, numberId) => ((await call(who, "POST", "/templates", { ...form, numberId })).status === 201 ? sentFrom() : "no");
  assert.deepStrictEqual([await madeOn(a, third), await madeOn(a, mine), await madeOn(a), await madeOn(b, third), await madeOn(a, "x")], ["44444/message_templates", "11111/message_templates", "11111/message_templates", "no", "no"]);
  assert.strictEqual((await call(a, "POST", "/messages", { ...send, templateId: "80001" })).status, 201);
  assert.strictEqual(sentFrom(), "444449/messages", "from the number it was made for");
  assert.strictEqual((await call(a, "DELETE", "/templates/80001")).status, 200);
  assert.strictEqual(sentFrom(), "44444/message_templates");
  assert.strictEqual((await call(b, "DELETE", "/templates/80001")).status, 404);
  assert.strictEqual((await edit(b, "80001")).status, 404, "not another client's");
  assert.ok((await call(a, "PUT", "/welcome", { ...setting, templateId: "80001" })).json.fields.templateId, "the automatic message goes from the main number");
  assert.strictEqual((await call(a, "DELETE", `/numbers/${third}`)).status, 200);
  await inCompany(ids.AAA, () => Message.deleteMany({ number: "444449" }));
  meta.calls = meta.calls.filter((c) => c.at !== "44444/subscribed_apps"); // counted for the others below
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

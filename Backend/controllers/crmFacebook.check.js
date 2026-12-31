// Run: node controllers/crmFacebook.check.js
// Needs mongod, as companyIsolation.check.js does (or TEST_MONGO_URI). Meta is played by a stand-in.
// Joining Pages, the leads their forms bring (once each, to the right client), and what was missed.
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
Object.assign(process.env, {
  JWT_SECRET: "facebook-check-secret-that-is-long-enough-0123456789",
  META_APP_ID: "1", META_APP_SECRET: "app-secret", META_LEADS_CONFIG_ID: "3", META_WEBHOOK_VERIFY_TOKEN: "our-word", META_GRAPH_VERSION: "",
});
delete process.env.CRM_MONGO_URI;

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const FacebookLead = require("../models/FacebookLead");
const FacebookPage = require("../models/FacebookPage");
const Lead = require("../models/Lead");
const { readAnswers, readPerson, checkPages } = require("../services/facebookLeads");
const { getLeadOptions, saveLeadOptions } = require("../services/leadOptions");
const { inCompany } = require("../utils/tenant");

// ---- reading a form, no server needed
const said = (o) => Object.entries(o).map(([name, v]) => ({ name, values: [v] }));
const person = (o, questions) => readPerson(readAnswers(said(o), questions));
assert.deepStrictEqual(person({ full_name: "Asha", phone_number: "+919876543210", email: "a@b.in" }), { businessName: "Asha", contactPerson: "Asha", email: "a@b.in", phone: "+91 9876543210", rest: [] });
assert.strictEqual(person({ first_name: "Asha", last_name: "Rao", company_name: "Rao Foods" }).businessName, "Rao Foods");
assert.strictEqual(person({ first_name: "Asha", last_name: "Rao" }).contactPerson, "Asha Rao");
assert.strictEqual(person({ q1: "98765 43210" }, [{ key: "q1", type: "CUSTOM", label: "WhatsApp number" }]).phone, "+91 9876543210", "their own phone question");
assert.strictEqual(person({ "how_many_people?": "5" }).businessName, "Facebook lead");
assert.strictEqual(readAnswers(said({ q: "k1" }), [{ key: "q", label: "City", options: [{ key: "k1", value: "Pune" }] }])[0].value, "Pune");

// ---- Meta's stand-in. Ids longer than a JavaScript number can hold, as Meta's are
const PAGES = { AAA: "900000000000000001", BBB: "900000000000000002" };
const FORM = "700000000000000001";
const leads = {}; // id -> what the form got
const meta = { fail: null, installed: new Set() };
const realFetch = global.fetch;
global.fetch = async (url, options = {}) => {
  if (!String(url).startsWith("https://graph.facebook.com/")) return realFetch(url, options);
  const u = new URL(url);
  const at = u.pathname.replace("/v27.0/", "");
  const method = options.method || "GET";
  const no = (code, message) => Response.json({ error: { code, message } }, { status: 400 });
  if (at === "oauth/access_token") return Response.json({ access_token: `user-${u.searchParams.get("code")}` });
  const key = String(options.headers?.Authorization || "").replace("Bearer ", "");
  if (at === "me/accounts") return Response.json({ data: key === "user-none" ? [] : [{ id: PAGES[key.slice(5)], name: `${key.slice(5)} Page`, access_token: `page-${key.slice(5)}` }] });
  if (meta.fail) return no(...meta.fail);
  const mine = PAGES[key.replace("page-", "")];
  if (at.endsWith("/subscribed_apps")) {
    if (!at.startsWith(mine)) return no(200, "Not your Page");
    if (method === "POST") meta.installed.add(mine);
    if (method === "DELETE") meta.installed.delete(mine);
    return Response.json(method === "GET" ? { data: meta.installed.has(mine) ? [{ id: "1" }] : [] } : { success: true });
  }
  if (at === `${mine}/leadgen_forms`) return Response.json({ data: [{ id: FORM }] });
  if (at === FORM) return Response.json({ name: "Diwali offer", questions: [{ key: "city", type: "CUSTOM", label: "City?" }, { key: "want", type: "CUSTOM", label: "What do you need?" }] });
  if (at === `${FORM}/leads`) return Response.json({ data: Object.values(leads).filter((l) => l.page === mine) });
  const lead = leads[at];
  if (!lead || lead.page !== mine) return no(100, "No such lead");
  return Response.json(u.searchParams.get("fields").includes("platform") ? { platform: "ig", campaign_name: "October" } : lead);
};
const filled = (id, tag, o) => { leads[id] = { id, page: PAGES[tag], form_id: FORM, created_time: new Date().toISOString().replace("Z", "+0000"), field_data: said(o) }; };

const startMongo = async () => {
  if (process.env.TEST_MONGO_URI) return { uri: process.env.TEST_MONGO_URI, stop: () => {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "crm-facebook-check-"));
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
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (who, method, url = "", body) => {
    const res = await fetch(`${base}/crm/facebook${url}`, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${who}` }, body: body && JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) };
  };
  // the ids as bare numbers, the way Meta sends them
  const hook = async (tag, id, secret = "app-secret") => {
    const text = `{"object":"page","entry":[{"id":${PAGES[tag]},"changes":[{"field":"leadgen","value":{"leadgen_id":${id},"page_id":${PAGES[tag]},"form_id":${FORM}}}]}]}`;
    const sign = `sha256=${crypto.createHmac("sha256", secret).update(text).digest("hex")}`;
    return (await fetch(`${base}/hooks/facebook`, { method: "POST", headers: { "Content-Type": "application/json", "X-Hub-Signature-256": sign }, body: text })).status;
  };

  await Promise.all([FacebookPage.init(), FacebookLead.init()]);
  const who = {};
  const ids = {};
  for (const tag of ["AAA", "BBB"]) {
    const company = await Company.create({ name: tag, plan: "start" });
    ids[tag] = company._id;
    const owner = await inCompany(company._id, () => Admin.create({ username: "Owner", email: `${tag}@check.test`, role: "admin", isOwner: true }));
    who[tag] = jwt.sign({ id: String(owner._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
  }
  const of = (tag, fn) => inCompany(ids[tag], fn);
  const early = (tag) => of(tag, () => Lead.countDocuments({ businessName: "Early" }));
  const leadsOf = (tag) => of(tag, () => Lead.find({ businessName: { $ne: "Early" } }).sort({ createdAt: 1 }).lean());
  const until = async (test, what) => {
    for (let i = 0; i < 60; i += 1) {
      if (await test()) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail(what);
  };

  // ---- joining
  assert.strictEqual((await fetch(`${base}/hooks/facebook?hub.mode=subscribe&hub.verify_token=our-word&hub.challenge=77`).then((r) => r.text())), "77");
  assert.deepStrictEqual((await call(who.AAA, "GET")).json.pages, []);
  assert.strictEqual((await call(who.AAA, "POST", "/connect", { code: "none" })).status, 400, "no Page ticked");
  // each form got one just before
  filled("800000000000000011", "AAA", { full_name: "Early", phone_number: "9876544444" });
  filled("800000000000000012", "BBB", { full_name: "Early", phone_number: "9876544444" });
  for (const tag of ["AAA", "BBB"]) assert.strictEqual((await call(who[tag], "POST", "/connect", { code: tag })).status, 200);
  assert.strictEqual(meta.installed.size, 2, "Meta tells us about both");
  assert.match((await call(who.BBB, "POST", "/connect", { code: "AAA" })).text, /another CRM/, "a Page is one client's");
  const seen = await call(who.AAA, "GET");
  assert.deepStrictEqual(seen.json.pages.map((p) => p.name), ["AAA Page"]);
  assert.ok(!/page-AAA|tokenEncrypted|app-secret/.test(seen.text), "keys stay here");
  assert.ok((await of("AAA", () => getLeadOptions())).sources.some((s) => s.label === "Facebook ads"), "a source of their own");
  for (const tag of ["AAA", "BBB"]) await until(async () => (await early(tag)) === 1, "the one from just before joining came too");

  // ---- a lead comes in: once, with everything in its place
  await of("AAA", () => saveLeadOptions({ fields: [{ label: "City" }] }));
  const page = `/${seen.json.pages[0].id}`;
  assert.strictEqual((await call(who.AAA, "PUT", page, { service: "nope" })).status, 400);
  assert.strictEqual((await call(who.AAA, "PUT", page, { service: "seo" })).status, 200);
  assert.strictEqual((await call(who.BBB, "PUT", page, { service: "seo" })).status, 404, "not theirs");
  const ONE = "800000000000000001";
  filled(ONE, "AAA", { full_name: "Asha", phone_number: "+919876543210", city: "Pune", want: "More orders" });
  assert.strictEqual(await hook("AAA", ONE, "wrong"), 401);
  assert.deepStrictEqual(await Promise.all([hook("AAA", ONE), hook("AAA", ONE)]), [200, 200]);
  assert.strictEqual(await hook("AAA", ONE), 200);
  const [lead, ...more] = await leadsOf("AAA");
  assert.strictEqual(more.length, 0, "told three times, one lead");
  assert.deepStrictEqual([lead.businessName, lead.phone, lead.custom.city, lead.services[0]], ["Asha", "+91 9876543210", "Pune", "seo"]);
  assert.match(lead.activities[0].note, /Instagram form "Diwali offer"\. Campaign: October\.\nCity\?: Pune\nWhat do you need\?: More orders/);
  assert.strictEqual((await of("AAA", () => getLeadOptions())).sources.find((s) => s.value === lead.source).label, "Facebook ads");
  assert.strictEqual((await leadsOf("BBB")).length, 0, "nothing at the other client");

  // the same person again: a note on their open lead; another product when the form names one
  filled("800000000000000002", "AAA", { full_name: "Asha R", phone_number: "9876543210" });
  filled("800000000000000003", "AAA", { full_name: "Ravi", phone_number: "9876500000", want: "Branding" });
  for (const id of ["800000000000000002", "800000000000000003"]) assert.strictEqual(await hook("AAA", id), 200);
  const two = await leadsOf("AAA");
  assert.deepStrictEqual(two.map((l) => [l.businessName, l.activities.length, l.services[0]]), [["Asha", 2, "seo"], ["Ravi", 1, "branding"]]);

  // deleted here: it does not come back
  await of("AAA", () => Lead.deleteOne({ _id: two[1]._id }));
  assert.strictEqual(await hook("AAA", "800000000000000003"), 200);
  assert.strictEqual((await leadsOf("AAA")).length, 1);

  // ---- Meta is busy: told to send it again. Meta says no: kept on the Page, and looked for later
  const FOUR = "800000000000000004";
  filled(FOUR, "AAA", { full_name: "Meena", phone_number: "9876511111" });
  meta.fail = [2, "Busy"];
  assert.strictEqual(await hook("AAA", FOUR), 500);
  meta.fail = [200, "Give the app lead access"];
  assert.strictEqual(await hook("AAA", FOUR), 200);
  assert.strictEqual((await call(who.AAA, "GET")).json.pages[0].problem, "Give the app lead access");
  meta.fail = null;
  await call(who.AAA, "GET"); // opening the page tries again
  await until(async () => (await leadsOf("AAA")).length === 2, "the missed lead came");
  await until(async () => !(await call(who.AAA, "GET")).json.pages[0].problem, "and the problem is gone");

  // the key ended: join again, and what came in between is there
  const FIVE = "800000000000000005";
  filled(FIVE, "AAA", { full_name: "Kiran", phone_number: "9876522222" });
  meta.fail = [190, "Key ended"];
  assert.strictEqual(await hook("AAA", FIVE), 200);
  assert.strictEqual((await call(who.AAA, "GET")).json.pages[0].lost, true);
  meta.fail = null;
  assert.strictEqual((await call(who.AAA, "POST", "/connect", { code: "AAA" })).status, 200);
  await until(async () => (await leadsOf("AAA")).length === 3, "leads missed while it was lost");
  assert.deepStrictEqual((await call(who.AAA, "GET")).json.pages.map((p) => [p.service, p.lost]), [["seo", false]], "the same Page, its product kept");

  // Meta never told us (the client took the app off): the daily check finds the lead and asks Meta again
  meta.installed.delete(PAGES.AAA);
  filled("800000000000000007", "AAA", { full_name: "Zoya", phone_number: "9876555555" });
  await checkPages();
  assert.strictEqual((await leadsOf("AAA")).length, 3, "not its turn yet");
  const tomorrow = new Date(Date.now() + 25 * 3600000);
  for (let i = 0; i < 3; i += 1) await checkPages(tomorrow); // both Pages, then nothing
  assert.strictEqual((await leadsOf("AAA")).length, 4);
  assert.ok(meta.installed.has(PAGES.AAA));

  // ---- letting go: its leads stay
  assert.strictEqual((await call(who.BBB, "DELETE", page)).status, 404);
  assert.strictEqual((await call(who.AAA, "DELETE", page)).status, 200);
  assert.strictEqual(meta.installed.has(PAGES.AAA), false);
  filled("800000000000000006", "AAA", { full_name: "Late", phone_number: "9876533333" });
  assert.strictEqual(await hook("AAA", "800000000000000006"), 200);
  assert.strictEqual((await leadsOf("AAA")).length, 4);

  server.close();
};

(async () => {
  const mongo = await startMongo();
  try {
    await mongoose.connect(mongo.uri, { dbName: "check_facebook" }); // its own: on GitHub all the checks share one mongod
    await main();
    console.log("Facebook leads: all checks passed");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
  await mongoose.disconnect();
  await mongo.stop();
  process.exit();
})();

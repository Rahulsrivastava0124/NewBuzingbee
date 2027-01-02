// Run: node controllers/companyIsolation.check.js
// The one check that needs a database: it starts its own empty mongod (or uses
// TEST_MONGO_URI, as CI does), never the one in .env.
// Onboards clients as BuzingBee's panel does, then goes through every CRM route as company A
// with company B's ids. A must never see, change or count B's data, nor reach BuzingBee's own
// back office; and that back office is no client, even when BuzingBee takes the CRM itself.
const assert = require("assert");
Object.assign(require("../services/dialLine").T, { hold: 50, gap: 50 }); // a phone waits 45 s for a call; not here
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
process.env.JWT_SECRET = "isolation-check-secret-that-is-long-enough-0123456789";
for (const k of ["AUTHKEY_API_KEY", "FIREBASE_PROJECT_ID", "SMTP_HOST", "SMTP_USER", "SMTP_PASS", "R2_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID"]) process.env[k] = "";

// TEST_TWO_DATABASES=1: the same, with the CRM in a database of its own (utils/databases.js)
const TWO = process.env.TEST_TWO_DATABASES === "1";
if (TWO) process.env.CRM_MONGO_URI = "set below"; // before the models are read
else delete process.env.CRM_MONGO_URI;

const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const CallTask = require("../models/CallTask");
const Company = require("../models/Company");
const CompanyBill = require("../models/CompanyBill");
const Device = require("../models/Device");
const WebForm = require("../models/WebForm");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Recording = require("../models/Recording");
const Role = require("../models/Role");
const TelecallerDocument = require("../models/TelecallerDocument");
const { HOME_ID, inCompany, acrossCompanies } = require("../utils/tenant");
const { crmDb, crmName, connect } = require("../utils/databases");
const { forgetEveryone } = require("../middleware/authMiddleware");
const HR = ["telecallers.update", "leaves.update", "salary.update", "papers.read"];
const TEAM = ["team.create", "team.update", "team.delete", "roles.create", "roles.update", "roles.delete"];

const ROUTERS = {
  "/api/admin": require("../routes/adminRoutes"),
  "/api/leads": require("../routes/leadRoutes"),
  "/api/mobile": require("../routes/mobileRoutes"),
  "/api/crm": require("../routes/crmRoutes"),
  "/api/companies": require("../routes/companyRoutes"),
  "/api/finance": require("../routes/financeRoutes"),
  "/api/settings": require("../routes/settingsRoutes"),
  "/api/analytics": require("../routes/analyticsRoutes"),
  "/api/enquiries": require("../routes/enquiryRoutes"),
};

const startMongo = async () => {
  if (process.env.TEST_MONGO_URI) return { uri: process.env.TEST_MONGO_URI, stop: () => {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "beeleads-check-"));
  const port = 27100 + (process.pid % 800);
  const proc = spawn("mongod", ["--dbpath", dir, "--port", String(port), "--bind_ip", "127.0.0.1", "--quiet"], { stdio: "ignore" });
  await new Promise((resolve, reject) => {
    proc.once("error", () => reject(new Error("mongod is not installed. Set TEST_MONGO_URI to an empty test database.")));
    proc.once("spawn", resolve);
  });
  return {
    uri: `mongodb://127.0.0.1:${port}`,
    stop: () => new Promise((done) => proc.once("exit", () => (fs.rmSync(dir, { recursive: true, force: true }), done())) && proc.kill()),
  };
};

const routesOf = (base) =>
  ROUTERS[base].stack
    .filter((l) => l.route)
    .flatMap((l) => Object.keys(l.route.methods).map((m) => ({ method: m.toUpperCase(), path: base + (l.route.path === "/" ? "" : l.route.path) })));

const main = async () => {
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  for (const [base, router] of Object.entries(ROUTERS)) app.use(base, router);
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const call = async (who, method, url, body, from = {}) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: { "Content-Type": "application/json", "X-BB-Device-Id": who.device || "", Authorization: `Bearer ${who.token}`, ...from },
      body: body === undefined || method === "GET" ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, text, json };
  };
  const PDF = `%PDF-1.4\n${"x".repeat(200)}`;
  const upload = async (who, tele, kind, name, content = PDF) => {
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", new Blob([content], { type: "application/pdf" }), name);
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/mobile/admin/telecallers/${tele}/documents`, {
      method: "POST", headers: { Authorization: `Bearer ${who.token}` }, body: form,
    });
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) };
  };
  const tokenFor = (id) => jwt.sign({ id: String(id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
  const good = (r, what) => { assert.ok(r.status < 300, `${what}: ${r.status} ${r.text.slice(0, 300)}`); return r.json; };

  // ---- 1. BuzingBee as it is today: records with no company, and the old indexes ----
  const old = { createdAt: new Date("2026-01-01"), updatedAt: new Date("2026-01-01") };
  const superId = new mongoose.Types.ObjectId();
  const teleId = new mongoose.Types.ObjectId();
  await Admin.collection.insertMany([
    { _id: superId, username: "Boss", email: Admin.SUPER_EMAIL, role: "super", phone: "9000000001", ...old },
    { _id: teleId, username: "HOME-SECRET Priya", email: "priya@home.test", role: "team", showCrm: true, telecaller: { enabled: true }, ...old },
  ]);
  await Lead.collection.insertOne({ leadId: "BB001", businessName: "HOME-SECRET Bakery", phone: "9111111111", stage: "new", dealStatus: "open", owner: teleId, activities: [], ...old });
  await Admin.collection.createIndex({ username: 1 }, { unique: true });
  await Lead.collection.createIndex({ leadId: 1 }, { unique: true });
  await mongoose.connection.collection("counters").insertOne({ key: "lead", seq: 1 });
  const boss = { token: tokenFor(superId) };

  // its panel has no leads: they are the CRM's
  assert.strictEqual((await call(boss, "GET", "/api/leads")).status, 403);

  // ---- 2. Onboarding: the first one also marks what was there as BuzingBee's own ----
  const client = (tag, n) => ({
    name: `${tag} Traders`, plan: "start", months: 3, telecallerSetup: true,
    owner: { name: "Rahul", phone: `98000000${n}0`, email: `owner@${tag.toLowerCase()}.test` },
  });
  assert.deepStrictEqual(good(await call(boss, "GET", "/api/companies"), "no client yet").companies, []);
  const ids = {};
  for (const [tag, n] of [["AAA", 1], ["BBB", 2]]) ids[tag] = good(await call(boss, "POST", "/api/companies", client(tag, n)), `onboard ${tag}`).id;
  const adopted = await Lead.collection.findOne({ leadId: "BB001" });
  assert.strictEqual(String(adopted.company), String(HOME_ID));
  assert.strictEqual(+adopted.updatedAt, +old.updatedAt, "dates stay as they were");
  const names = [...(await Lead.collection.indexes()), ...(await Admin.collection.indexes())].map((i) => i.name);
  assert.ok(!names.includes("leadId_1") && !names.includes("username_1"), "old rules are gone");
  assert.ok(names.includes("company_1_leadId_1") && names.includes("company_1_username_1"), "new rules are there");

  assert.strictEqual((await call(boss, "POST", "/api/companies", client("AAA", 1))).status, 400, "one email, one account");
  const bill = await CompanyBill.findOne({ company: ids.AAA }).lean();
  assert.deepStrictEqual([bill.subtotal, bill.gst, bill.total], [7200, 1296, 8496]); // 3 x 1,800 + 1,800 setup
  // BuzingBee sees counts only
  const list = await call(boss, "GET", "/api/companies");
  assert.ok(!/Bakery|Priya/.test(list.text), "no lead or telecaller names for BuzingBee");
  // Its own back office is not a client: not listed, not counted, not opened, and without a CRM Team page
  assert.deepStrictEqual(list.json.companies.map((c) => c.id).sort(), [ids.AAA, ids.BBB].sort());
  assert.strictEqual(good(await call(boss, "GET", "/api/companies/use?days=84"), "use of all").now.leads, 0, "BuzingBee's own lead is not a client's");
  for (const [method, url] of [["GET", `/${HOME_ID}`], ["PATCH", `/${HOME_ID}`], ["POST", `/${HOME_ID}/purchase`], ["GET", `/use?company=${HOME_ID}`]]) {
    assert.strictEqual((await call(boss, method, `/api/companies${url}`, { months: 1 })).status, 404, `${method} ${url}`);
  }
  for (const url of ["/api/crm/team", "/api/crm/company"]) assert.strictEqual((await call(boss, "GET", url)).status, 403, url);

  // ---- 3. The same work in both companies ----
  const world = {};
  for (const tag of ["AAA", "BBB"]) {
    const owner = await inCompany(ids[tag], () => Admin.findOne({ isOwner: true }));
    const w = { tag, owner: { token: tokenFor(owner._id), device: `phone-${tag}` } };
    const as = (m, u, b) => call(w.owner, m, u, b).then((r) => good(r, `${tag} ${m} ${u}`));
    w.ownerId = String(owner._id);
    w.tele = (await as("POST", "/api/mobile/admin/telecallers", {
      username: "Priya", email: `priya@${tag.toLowerCase()}.test`, phone: tag === "AAA" ? "9222222222" : "9222222223", callingNumber: "9333333333", salary: 10000,
    })).id;
    // another company's telecaller number would lock that telecaller out of the app
    if (tag === "BBB") assert.strictEqual((await call(w.owner, "POST", "/api/mobile/admin/telecallers", { username: "Decoy", email: "decoy@bbb.test", phone: "+91 92222 22222", salary: 1 })).status, 400, "a number in use elsewhere");
    w.lead = (await as("POST", "/api/leads", { businessName: `${tag}-SECRET Shop`, phone: "9444444444", source: "google", owner: w.tele })).lead;
    w.activity = (await as("POST", `/api/leads/${w.lead._id}/activities`, { type: "note", note: `${tag}-SECRET note` })).lead.activities[0]._id;
    w.leave = (await as("POST", `/api/mobile/admin/telecallers/${w.tele}/leaves`, { date: "2026-12-08", reason: `${tag}-SECRET` })).id;
    w.task = (await as("POST", "/api/mobile/admin/tasks", { leadId: w.lead._id, note: `${tag}-SECRET` })).task.id;
    w.device = (await as("POST", "/api/mobile/devices/register", { deviceId: w.owner.device, model: `${tag}-SECRET` })).device.id;
    await as("POST", "/api/mobile/call-logs", {
      rows: [{ sourceCallId: "1", phone: "9444444444", direction: "outbound", durationSec: 30, startedAt: new Date().toISOString() }],
    });
    w.call = String((await inCompany(ids[tag], () => CallRecord.findOne()))._id);
    w.recording = String((await inCompany(ids[tag], () => new Recording({ admin: w.ownerId, call: w.call, r2Key: `${tag}-SECRET.m4a` }).save()))._id);
    w.doc = good(await upload(w.owner, w.tele, "aadhaar", `${tag}-SECRET.pdf`), "Aadhaar card").documents[0].id;
    w.role = (await as("POST", "/api/crm/roles", { name: `${tag}-SECRET role`, portal: "team", permissions: HR })).id;
    w.person = (await as("POST", "/api/crm/team", {
      name: `${tag}-SECRET Amit`, email: `amit@${tag.toLowerCase()}.test`, phone: "9555555555", roleId: w.role,
    })).id;
    w.sales = { token: tokenFor(w.person) };
    await as("PUT", "/api/leads/options", { sources: [{ label: `${tag}-SECRET source` }, { value: "website", label: "Website" }, { value: "other", label: "Other" }, { value: "google", label: "Google" }] });
    world[tag] = w;
  }
  const { AAA: a, BBB: b } = world;
  assert.strictEqual(a.lead.leadId, "L001");
  assert.strictEqual(b.lead.leadId, "L001", "each company counts its own leads");

  // ---- 4. Everything B has, as it should still be at the end ----
  const snapshot = () =>
    inCompany(ids.BBB, async () =>
      JSON.stringify(await Promise.all([Admin, Lead, CallRecord, CallTask, Recording, Device, Leave, Role, TelecallerDocument].map((M) => M.find().sort({ _id: 1 }).lean()))),
    );
  const before = await snapshot();

  // ---- 5. Every CRM route as A, with B's ids wherever an id can go ----
  const bIds = { lead: b.lead._id, tele: b.tele, device: b.device, call: b.call, recording: b.recording, task: b.task, leave: b.leave, role: b.role, person: b.person, owner: b.ownerId, activity: b.activity };
  const body = {
    leadId: b.lead._id, callRecordId: b.call, assigneeId: b.tele, owner: b.tele, roleId: b.role, device: b.device, ids: [b.lead._id],
    action: "delete", stage: "contacted", businessName: "Taken over", name: "Taken Over", username: "Taken Over", email: "taken@over.test",
    phone: "9666666666", type: "note", note: "x", date: "2026-12-09", month: "2026-11", status: "done", outcome: "x", company: ids.BBB, access: {},
    key: "x", contentType: "audio/mp4", bytes: 10, accepted: true,
  };
  let tried = 0;
  for (const base of ["/api/leads", "/api/mobile", "/api/crm"]) {
    for (const route of routesOf(base)) {
      const params = route.path.match(/:\w+/g) || [];
      if (!params.length) {
        if (route.method !== "GET") continue; // done below, one by one
        for (const query of ["", `?owner=${b.tele}&leadId=${b.lead._id}&device=${b.device}&company=${ids.BBB}&q=SECRET`]) {
          for (const who of [a.owner, a.sales]) {
            const r = await call(who, "GET", route.path + query);
            assert.ok(!/BBB-SECRET|HOME-SECRET/.test(r.text), `${route.path}${query} shows another company's data`);
            tried += 1;
          }
        }
        continue;
      }
      for (const id of Object.values(bIds)) {
        const url = params.reduce((u, p, i) => u.replace(p, i === 0 ? id : ({ ":leaveId": b.leave, ":docId": b.doc })[p] || b.activity), route.path);
        for (const status of ["done", "approved"]) {
          const r = await call(a.owner, route.method, url, { ...body, status });
          assert.ok([400, 403, 404].includes(r.status), `${route.method} ${url} gave ${r.status}: ${r.text.slice(0, 200)}`);
          assert.ok(!/BBB-SECRET/.test(r.text), `${route.method} ${url} shows another company's data`);
          tried += 1;
        }
      }
    }
  }
  // the ones that take B's ids in the body
  const refused = async (method, url, b2) => {
    const r = await call(a.owner, method, url, b2);
    assert.ok([400, 403, 404].includes(r.status), `${method} ${url} gave ${r.status}: ${r.text.slice(0, 200)}`);
  };
  await refused("POST", "/api/leads", { businessName: "X", owner: b.tele });
  await refused("PUT", `/api/leads/${a.lead._id}`, { owner: b.tele });
  await refused("PUT", `/api/leads/${a.lead._id}`, { partner: b.tele });
  await refused("POST", "/api/leads/bulk", { ids: [a.lead._id], action: "assign", owner: b.tele });
  await refused("POST", "/api/mobile/admin/tasks", { leadId: b.lead._id });
  await refused("POST", "/api/mobile/admin/tasks", { leadId: a.lead._id, assigneeId: b.tele });
  await refused("POST", "/api/mobile/dial", { leadId: b.lead._id });
  await refused("POST", "/api/crm/team", { name: "New", email: "new@aaa.test", phone: "9777777777", roleId: b.role });
  await refused("PUT", `/api/mobile/admin/telecallers/${a.tele}`, { username: "Priya", email: "priya@aaa.test", device: b.device });
  for (const action of ["delete", "stage"]) {
    assert.strictEqual(good(await call(a.owner, "POST", "/api/leads/bulk", { ids: [b.lead._id], action, stage: "contacted" }), action).count, 0);
  }
  // an import doesn't tell A that B already has this number
  assert.strictEqual(good(await call(a.owner, "POST", "/api/leads/import", { rows: [{ business: "Imported", phone: "9444444400" }] }), "import").created, 1);
  await call(a.owner, "POST", "/api/mobile/leads/from-call", { phone: "9444444401", callRecordId: b.call });
  // the app's New lead form: what was asked is on the lead, and B's call stays B's
  const { products } = good(await call(a.owner, "GET", "/api/leads/options"), "options").options;
  const typed = good(
    await call(a.owner, "POST", "/api/mobile/leads", { contactPerson: "Meena", phone: "9444444402", services: [products[0].value], temperature: "hot", note: "Wants a price", callRecordId: b.call }),
    "new lead from the app",
  ).lead;
  assert.deepStrictEqual(
    [typed.businessName, typed.contactPerson, typed.services, typed.temperature, typed.activities.map((x) => [x.type, x.note])],
    ["Meena", "Meena", [products[0].value], "hot", [["note", "Wants a price"]]],
  );
  await refused("POST", "/api/mobile/leads", { businessName: "X", services: ["not-in-the-list"] });
  await refused("POST", "/api/mobile/leads", { phone: "9444444403" });
  await call(a.owner, "POST", `/api/mobile/leads/${a.lead._id}/outcome`, { outcome: "connected", callRecordId: b.call });
  assert.strictEqual(await snapshot(), before, "B's data must be exactly as it was");

  // ---- 6. BuzingBee's own back office is shut to clients, whatever is added to it ----
  const PUBLIC = /^\/api\/(settings\/brand|enquiries\/(otp|submit)|analytics\/(track|collect|event)|admin\/login)/;
  const MINE = new Set(["GET /api/admin/profile", "PUT /api/admin/profile", "GET /api/admin/users"]);
  for (const base of ["/api/admin", "/api/companies", "/api/finance", "/api/settings", "/api/analytics", "/api/enquiries"]) {
    for (const route of routesOf(base)) {
      if (PUBLIC.test(route.path) || MINE.has(`${route.method} ${route.path}`) || route.path === "/api/admin/register") continue;
      const r = await call(a.owner, route.method, route.path.replace(/:\w+/g, String(superId)), {});
      assert.strictEqual(r.status, 403, `${route.method} ${route.path} is open to a client: ${r.status} ${r.text.slice(0, 200)}`);
      tried += 1;
    }
  }

  // ---- 7. Inside a company: a role gives what it says ----
  good(await call(a.owner, "PUT", `/api/crm/roles/${a.role}`, { name: "Sales plain", portal: "team", permissions: ["leads.create", "leads.update", "reports.read"] }), "role change");
  assert.strictEqual(good(await call(a.sales, "GET", "/api/leads"), "own leads").leads.length, 0, "a salesperson sees their own leads only");
  assert.strictEqual((await call(a.sales, "GET", `/api/leads/${a.lead._id}`)).status, 404);
  const numbers = async (who) => good(await call(who, "GET", "/api/crm/analytics?days=7"), "analytics");
  const [all, own] = [await numbers(a.owner), await numbers(a.sales)];
  assert.ok(all.everyone && all.now.leads >= 1 && all.now.calls === 1 && all.people.length, "the owner's analytics cover the company");
  assert.deepStrictEqual([own.everyone, own.now.leads, own.now.calls, own.people], [false, 0, 0, []], "a salesperson's cover their own work");
  // the reports: the owner's cover the company and add up the same however they are cut;
  // a salesperson's cover their own work, also when they ask for someone else's
  const report = async (who, query) => good(await call(who, "GET", `/api/crm/reports?${query}`), "report");
  const sumOf = ({ rows }, key) => rows.reduce((n, r) => n + r[key], 0);
  const [months, days, persons, sources] = await Promise.all(["month", "day", "person", "source"].map((by) => report(a.owner, `by=${by}`)));
  const companyLeads = await inCompany(ids.AAA, () => Lead.countDocuments());
  assert.deepStrictEqual([months, days, persons, sources].map((r) => sumOf(r, "leads")), Array(4).fill(companyLeads), "every lead of the company, and no one else's");
  assert.deepStrictEqual([months, days, persons].map((r) => sumOf(r, "calls")), [1, 1, 1]);
  const colleagues = (await inCompany(ids.AAA, () => Admin.find().distinct("_id"))).map(String).sort();
  assert.deepStrictEqual(persons.people.map((p) => p._id).sort(), colleagues, "its own people only");
  const mine = await report(a.sales, `by=person&person=${a.tele}`);
  assert.deepStrictEqual([mine.everyone, mine.by, mine.people, sumOf(mine, "leads"), sumOf(mine, "calls")], [false, "month", [], 0, 0]);
  assert.strictEqual((await call(a.sales, "GET", "/api/crm/team")).status, 403);
  assert.strictEqual((await call(a.sales, "GET", "/api/mobile/admin/telecallers")).status, 403);
  // nobody can give away more than they have
  good(await call(a.owner, "PUT", `/api/crm/roles/${a.role}`, { name: "Team lead", portal: "team", permissions: TEAM }), "users only");
  assert.strictEqual((await call(a.sales, "POST", "/api/crm/roles", { name: "Boss", permissions: HR })).status, 403);
  assert.strictEqual((await call(a.owner, "POST", "/api/crm/roles", { name: "team LEAD", permissions: HR })).status, 400, "one of a name");
  assert.strictEqual((await call(a.sales, "PUT", `/api/crm/roles/${a.role}`, { name: "Team lead", permissions: [...TEAM, ...HR] })).status, 403);
  const adminRole = await inCompany(ids.AAA, () => Role.findOne({ name: "Admin" }));
  // each person's open and late leads on the Team page: the company's own, and only for someone who sees everyone's
  const teamOf = async (who) => good(await call(who, "GET", "/api/crm/team"), "the team").people;
  const ownersLeads = async () => (await teamOf(a.owner)).find((p) => p.isOwner).leads;
  const was = await ownersLeads();
  const inDays = (n) => new Date(Date.now() + n * 86400000);
  const ofOwner = { owner: new mongoose.Types.ObjectId(String(a.ownerId)), dealStatus: "open" };
  await Lead.collection.insertMany([
    { ...ofOwner, company: new mongoose.Types.ObjectId(ids.AAA), leadId: "T1", nextFollowUpAt: inDays(-2) },
    { ...ofOwner, company: new mongoose.Types.ObjectId(ids.AAA), leadId: "T2", nextFollowUpAt: inDays(2) },
    { ...ofOwner, company: new mongoose.Types.ObjectId(ids.AAA), leadId: "T3" },
    { ...ofOwner, company: new mongoose.Types.ObjectId(ids.AAA), leadId: "T4", nextFollowUpAt: inDays(-2), dealStatus: "lost" },
    { ...ofOwner, company: new mongoose.Types.ObjectId(ids.BBB), leadId: "T5", nextFollowUpAt: inDays(-2) },
  ]);
  assert.deepStrictEqual(await ownersLeads(), { open: was.open + 3, late: was.late + 1 });
  assert.ok((await teamOf(a.sales)).every((p) => !p.leads), "not without everyone's leads");
  await Lead.collection.deleteMany({ leadId: /^T\d$/ });
  assert.strictEqual((await call(a.sales, "POST", "/api/crm/team", { name: "Friend", email: "f@aaa.test", phone: "9888888888", roleId: adminRole._id })).status, 400);
  assert.strictEqual((await call(a.sales, "DELETE", `/api/crm/team/${a.ownerId}`)).status, 403, "the owner can't be removed");

  // a role from before permissions keeps what its switches gave
  const switches = async (access) => {
    await crmDb.collection("roles").updateOne({ _id: new mongoose.Types.ObjectId(String(a.role)) }, { $unset: { permissions: 1 }, $set: { access } });
    forgetEveryone();
  };
  await switches({ hr: true });
  assert.strictEqual((await call(a.sales, "GET", "/api/mobile/admin/telecallers")).status, 200);
  assert.strictEqual((await call(a.sales, "GET", "/api/crm/team")).status, 403);
  // someone who may look at telecallers but not at pay, leaves or papers doesn't get them; and
  // their save can't change the pay
  const theirPage = `/api/mobile/admin/telecallers/${a.tele}`;
  const ownerView = good(await call(a.owner, "GET", theirPage), "the owner's view");
  assert.ok(ownerView.telecaller.salary > 0 && ownerView.documents.length && "net" in ownerView.telecaller);
  good(await call(a.owner, "PUT", `/api/crm/roles/${a.role}`, { name: "Floor manager", portal: "team", permissions: ["telecallers.update"] }), "no pay");
  const plainView = good(await call(a.sales, "GET", theirPage), "their view");
  assert.deepStrictEqual([plainView.documents, plainView.leaves, plainView.payslips, plainView.telecaller.payDue], [[], [], [], null]);
  const inList = good(await call(a.sales, "GET", "/api/mobile/admin/telecallers"), "the list").telecallers[0];
  for (const k of ["salary", "incentivePct", "salaryDay", "net", "incentive"]) assert.ok(!(k in plainView.telecaller) && !(k in inList), `${k} is shown`);
  good(await call(a.sales, "PUT", theirPage, { username: ownerView.telecaller.username, salary: 999999, incentivePct: 50, paidLeaves: 9 }), "their save");
  const saved = good(await call(a.owner, "GET", theirPage), "after").telecaller;
  assert.deepStrictEqual([saved.salary, saved.incentivePct, saved.paidLeaves], [ownerView.telecaller.salary, ownerView.telecaller.incentivePct, ownerView.telecaller.paidLeaves]);
  good(await call(a.owner, "PUT", `/api/crm/roles/${a.role}`, { name: "Team lead", portal: "team", permissions: TEAM }), "as it was");

  // A's own stage is A's alone (the list is kept in memory between requests)
  const { options } = good(await call(a.owner, "GET", "/api/leads/options"), "options");
  good(await call(a.owner, "PUT", "/api/leads/options", { stages: [...options.stages, { label: "Demo done" }] }), "own stage");
  good(await call(a.owner, "PUT", `/api/leads/${a.lead._id}`, { stage: "demo-done" }), "A uses its stage");
  assert.strictEqual((await call(b.owner, "PUT", `/api/leads/${b.lead._id}`, { stage: "demo-done" })).status, 400, "B doesn't have A's stage");
  good(await call(b.owner, "PUT", `/api/leads/${b.lead._id}`, { stage: "contacted" }), "B's own stages");
  good(await call(a.owner, "PUT", `/api/leads/${a.lead._id}`, { stage: "demo-done" }), "A still has it");

  // Taking a used choice off a list moves A's leads to another one, and only A's
  const listsOf = async (w) => good(await call(w.owner, "GET", "/api/leads/options"), "lists").options;
  const dropping = async (list, value, to) =>
    call(a.owner, "PUT", "/api/leads/options", { [list]: (await listsOf(a))[list].filter((o) => o.value !== value), ...(to !== undefined && { moved: { [list]: { [value]: to } } }) });
  for (const w of [a, b]) {
    good(await call(w.owner, "PUT", "/api/leads/options", { fields: [{ label: "Floor", type: "text" }], products: [...(w.products = (await listsOf(w)).products), { label: "Seo" }, { label: "Branding" }] }), "own field");
    w.seo = good(await call(w.owner, "POST", "/api/leads", { businessName: "Two services", services: ["seo", "branding"], custom: { floor: "2" } }), "with services").lead;
  }
  const seoOf = async (w) => good(await call(w.owner, "GET", `/api/leads/${w.seo._id}`), "that lead").lead;
  assert.strictEqual((await dropping("products", "seo")).status, 400, "used, and nobody said what to do");
  assert.strictEqual((await dropping("products", "seo", "nope")).status, 400);
  assert.strictEqual((await dropping("stages", "demo-done", "won")).status, 400, "a lead isn't won this way");
  assert.strictEqual((await dropping("sources", "website", "")).status, 200, "the CRM's own one just stays");
  good(await dropping("products", "seo", "branding"), "to another");
  assert.deepStrictEqual((await seoOf(a)).services, ["branding"], "once, not twice");
  good(await dropping("products", "branding", ""), "to none");
  good(await dropping("fields", "floor", ""), "a field with what was in it");
  assert.deepStrictEqual([(await seoOf(a)).services, (await seoOf(a)).custom?.floor], [[], undefined]);
  assert.deepStrictEqual([(await seoOf(b)).services, (await seoOf(b)).custom], [["seo", "branding"], { floor: "2" }], "B's lead is as it was");

  // New leads go to the people of their service, in turn; only to this company's own
  const seoFor = (people) => call(a.owner, "PUT", "/api/leads/options", { products: [...a.products, { label: "Seo" }].map((p) => (p.label === "Seo" ? { ...p, people } : p)) });
  const kept = good(await seoFor([a.tele, a.ownerId, b.tele, "junk"]), "people of a service").options.products.find((p) => p.value === "seo").people;
  assert.deepStrictEqual(kept, [a.tele, a.ownerId], "B's telecaller is not A's to choose");
  const asked = [];
  const add = async (body) => {
    const { lead } = good(await call(a.owner, "POST", "/api/leads", { businessName: "By service", ...body }), "by service");
    asked.push(lead._id);
    return String(lead.owner?._id || lead.owner);
  };
  const turns = [await add({ services: ["seo"] }), await add({ services: ["seo"] }), await add({ services: ["seo"] })];
  assert.deepStrictEqual([turns[0] !== turns[1], turns[0] === turns[2], [...turns.slice(0, 2)].sort()], [true, true, [a.tele, a.ownerId].sort()], "in turn");
  assert.strictEqual(await add({ services: ["seo"], owner: turns[2] }), turns[2], "a chosen person wins");
  assert.strictEqual(await add({}), a.ownerId, "no service: whoever adds it");
  good(await call(a.owner, "POST", "/api/leads/import", { rows: [1, 2, 3, 4].map((n) => ({ Company: `Row ${n}`, Services: "Seo" })) }), "import");
  const rows = await inCompany(ids.AAA, () => Lead.find({ businessName: /^Row / }).lean());
  assert.deepStrictEqual([a.tele, a.ownerId].map((id) => rows.filter((l) => String(l.owner) === id).length), [2, 2], "an import is shared out");
  // nobody's, until its service is filled in
  await inCompany(ids.AAA, () => Lead.updateOne({ _id: asked[4] }, { $unset: { owner: "" } }));
  const picked = good(await call(a.owner, "PUT", `/api/leads/${asked[4]}`, { services: ["seo"] }), "service filled in").lead;
  assert.ok([a.tele, a.ownerId].includes(String(picked.owner?._id)));
  for (const id of [...asked, ...rows.map((l) => l._id)]) good(await call(a.owner, "DELETE", `/api/leads/${id}`), "gone again");
  good(await call(a.owner, "PUT", "/api/leads/options", { products: a.products }), "as it was");
  for (const w of [a, b]) good(await call(w.owner, "DELETE", `/api/leads/${w.seo._id}`), "gone again");
  good(await call(b.owner, "PUT", "/api/leads/options", { fields: [], products: b.products }), "as it was");

  // A telecaller on the website (the CRM): their own leads and nothing else
  const teleWeb = (method, url, body) => call({ token: tokenFor(a.tele) }, method, url, body, { "X-App": "crm" });
  const teleLead = good(await teleWeb("POST", "/api/leads", { businessName: "Tele's own" }), "a telecaller adds a lead").lead;
  const teleSees = good(await teleWeb("GET", `/api/leads?owner=${a.ownerId}`), "their leads").leads;
  assert.ok(teleSees.some((l) => l._id === teleLead._id) && teleSees.every((l) => String(l.owner._id) === String(a.tele)), "nobody else's, whatever is asked");
  // A lead with a second person: they see it, find it and may change it; a search shows them nobody else's
  const shared = good(await call(a.owner, "POST", "/api/leads", { businessName: "Shared shop" }), "a lead to share").lead._id;
  await call(a.owner, "POST", "/api/leads", { businessName: "Shared by nobody" });
  const teleFinds = async () => good(await teleWeb("GET", "/api/leads?search=shared"), "their search").leads.map((l) => l.businessName);
  const teleOpen = async () => (await inCompany(ids.AAA, () => Lead.countDocuments({ ...Lead.workedBy(a.tele), dealStatus: "open" })));
  assert.deepStrictEqual(await teleFinds(), []);
  const [openBefore, ownersBefore] = [await teleOpen(), await ownersLeads()];
  const both = good(await call(a.owner, "PUT", `/api/leads/${shared}`, { partner: a.tele }), "a second person").lead;
  assert.deepStrictEqual([both.owner._id, both.partner._id].map(String), [a.ownerId, a.tele].map(String), "both come back with their names");
  assert.deepStrictEqual(await teleFinds(), ["Shared shop"]);
  assert.strictEqual(await teleOpen(), openBefore + 1);
  assert.deepStrictEqual(await ownersLeads(), ownersBefore, "still one lead for the first");
  good(await teleWeb("PUT", `/api/leads/${shared}`, { stage: "contacted" }), "they may change it");
  assert.strictEqual((await teleWeb("PUT", `/api/leads/${shared}`, { partner: "" })).status, 403, "but not who has it");
  const alone = good(await call(a.owner, "PUT", `/api/leads/${shared}`, { owner: a.tele, partner: "" }), "the second takes over").lead;
  assert.deepStrictEqual([String(alone.owner._id), alone.partner], [String(a.tele), null]);
  good(await call(a.owner, "PUT", `/api/leads/${shared}`, { owner: a.ownerId }), "back to the owner");
  assert.deepStrictEqual(await teleFinds(), []);

  const notTheirs = (await inCompany(ids.AAA, () => Lead.findOne({ owner: { $ne: a.tele } }).lean()))._id;
  for (const [method, url, body, status] of [
    ["GET", `/api/leads/${notTheirs}`, undefined, 404],
    ["PUT", `/api/leads/${notTheirs}`, { stage: "contacted" }, 404],
    ["PUT", `/api/leads/${teleLead._id}`, { stage: "contacted" }, 200],
    ["PUT", `/api/leads/${teleLead._id}`, { owner: a.ownerId }, 403],
    ["DELETE", `/api/leads/${teleLead._id}`, undefined, 403],
    ["POST", "/api/leads/import", { rows: [] }, 403],
    ["PUT", "/api/leads/options", {}, 403],
    ...["/api/crm/reports", "/api/crm/analytics", "/api/crm/team", "/api/crm/company", "/api/mobile/admin/telecallers", "/api/mobile/admin/devices"].map((url) => ["GET", url, undefined, 403]),
  ]) assert.strictEqual((await teleWeb(method, url, body)).status, status, `${method} ${url} by a telecaller`);
  await inCompany(ids.AAA, () => Lead.deleteOne({ _id: teleLead._id }));

  // A telecaller's papers: for people with HR access, on that person's own page only
  const papers = `/api/mobile/admin/telecallers/${a.tele}/documents`;
  assert.strictEqual((await call(a.owner, "GET", `${papers}/${a.doc}`)).text, PDF, "the file comes back as it was");
  assert.strictEqual((await call(a.owner, "GET", `${papers}/${b.doc}`)).status, 404, "not another company's, from one's own page");
  assert.strictEqual((await call(a.owner, "DELETE", `${papers}/${b.doc}`)).status, 404);
  assert.strictEqual((await call(a.sales, "GET", `${papers}/${a.doc}`)).status, 403, "needs HR access");
  assert.strictEqual((await call({ token: tokenFor(a.tele) }, "GET", `${papers}/${a.doc}`)).status, 403, "not for telecallers");
  assert.strictEqual((await upload(a.sales, a.tele, "aadhaar", "x.pdf")).status, 403);
  assert.strictEqual((await upload(a.owner, a.tele, "aadhaar", "x.pdf", "<script>")).status, 400, "a PDF or a photo, whatever it says it is");
  assert.strictEqual((await upload(a.owner, a.tele, "constructor", "x.pdf")).status, 400);
  good(await upload(a.owner, a.tele, "aadhaar", "back.pdf"), "the other side");
  assert.strictEqual((await upload(a.owner, a.tele, "aadhaar", "third.pdf")).status, 400, "two sides, no more");
  const shown = good(await call(a.owner, "GET", `/api/mobile/admin/telecallers/${a.tele}`), "their page");
  assert.deepStrictEqual(shown.documents.map((d) => d.filename), ["AAA-SECRET.pdf", "back.pdf"]);
  assert.ok(!JSON.stringify(shown).includes("xxxx"), "the list never carries the files");
  assert.strictEqual(good(await call(a.owner, "DELETE", `${papers}/${a.doc}`), "remove").documents.length, 1);

  // What BuzingBee sees of the use: counts, of all companies together or of one
  const use = async (q = "") => good(await call(boss, "GET", `/api/companies/use?days=7${q}`), "use");
  const [every, one] = [await use(), await use(`&company=${ids.AAA}`)];
  assert.deepStrictEqual([every.now.calls, every.now.answered, one.now.calls, one.now.answered], [2, 2, 1, 1]);
  assert.deepStrictEqual([one.daily.length, one.daily.at(-1).calls, one.before.calls], [7, 1, 0]);
  assert.ok(every.now.leads > one.now.leads && !/SECRET/.test(JSON.stringify(every)));
  assert.strictEqual((await call(boss, "GET", "/api/companies/use?company=x")).status, 404);
  assert.strictEqual(good(await call(boss, "GET", "/api/companies"), "list").companies.find((c) => c.id === ids.AAA).usage.phones, 1);

  // A phone's calls, a line per number: one number written two ways is one line, and only this company's calls
  good(await call(a.owner, "POST", "/api/mobile/call-logs", {
    rows: [
      { sourceCallId: "2", phone: "+919444444444", direction: "outbound", durationSec: 0, startedAt: "2026-12-01T10:00:00Z" },
      { sourceCallId: "3", phone: "9777777777", direction: "outbound", durationSec: 40, startedAt: "2026-12-02T10:00:00Z" },
      { sourceCallId: "4", phone: "+91 97777 77777", direction: "outbound", durationSec: 0, startedAt: "2026-12-03T10:00:00Z" },
    ],
  }), "more calls");
  const numbersOf = async (who, q = "") => good(await call(who, "GET", `/api/mobile/admin/devices/${a.device}/numbers${q}`), "numbers");
  const lines = (r) => r.numbers.map((n) => [n.number, n.calls, n.connected, n.seconds, n.result, n.lead?.businessName || ""]);
  const byNumber = await numbersOf(a.owner);
  assert.deepStrictEqual(lines(byNumber), [["9444444444", 2, 1, 30, "connected", "AAA-SECRET Shop"], ["9777777777", 2, 1, 40, "not-answered", ""]]);
  assert.deepStrictEqual(byNumber.total, { numbers: 2, reached: 2, calls: 4, connected: 2, seconds: 70, recordings: 0 });
  const firstOnly = await numbersOf(a.owner, "?limit=1");
  assert.deepStrictEqual([firstOnly.numbers.length, firstOnly.total.calls], [1, 4], "the total covers the phone, not the page");
  assert.strictEqual((await call(a.sales, "GET", `/api/mobile/admin/devices/${a.device}/numbers`)).status, 403, "needs Phones access");
  // it becomes a lead: its earlier calls are on its timeline, and the line carries its name
  const turned = good(await call(a.owner, "POST", "/api/leads", { businessName: "AAA-SECRET Later", phone: "97777 77777", source: "google" }), "a lead from the number").lead;
  assert.strictEqual(lines(await numbersOf(a.owner))[1][5], "AAA-SECRET Later");
  const timeline = async (who, q) => good(await call(who, "GET", `/api/mobile/calls?${q}`), "timeline").calls;
  assert.deepStrictEqual((await timeline(a.owner, `leadId=${turned._id}`)).map((c) => [c.phone, c.by]), [["+91 97777 77777", "Rahul"], ["9777777777", "Rahul"]]);
  assert.strictEqual((await timeline(a.owner, "number=%2B919444444444")).length, 2);
  assert.strictEqual((await timeline(b.owner, "number=9444444444")).length, 1, "the same number in B is B's own call");
  assert.strictEqual((await timeline(b.owner, `leadId=${turned._id}`)).length, 0, "nothing by another company's lead");
  assert.strictEqual((await timeline({ token: tokenFor(a.tele) }, "number=9444444444")).length, 0, "a telecaller hears their own calls only");
  good(await call(a.owner, "DELETE", `/api/leads/${turned._id}`), "tidy up");
  await inCompany(ids.AAA, () => CallRecord.deleteMany({ sourceCallId: { $in: ["2", "3", "4"] } }));

  // The phones of a client: the phone itself, never whose it is, its numbers or its place
  await inCompany(ids.AAA, () => Device.updateOne(
    { _id: a.device }, { $set: { deviceName: "Priya's phone", phoneNumbers: ["9333333333"], location: { lat: 1, lng: 2, at: new Date(), place: "Dhanbad" } } },
  ));
  const page = async (id) => good(await call(boss, "GET", `/api/companies/${id}`), "company page");
  const [phone, ...more] = (await page(ids.AAA)).phones;
  assert.deepStrictEqual([phone.id, phone.model, phone.status, more.length], [a.device, "AAA-SECRET", "never", 0]);
  assert.ok(!/Priya|Rahul|9333333333|Dhanbad|"user"|"name"/.test(JSON.stringify(phone)), "nothing about the person");

  // A client's logo: added by BuzingBee or by its own owner, and seen by that client's people only
  const logo = async (who, bytes, type = "image/png", path = `/api/companies/${ids.AAA}/logo`) => {
    const form = new FormData();
    form.append("logo", new Blob([bytes], { type }), "logo.png");
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method: "POST", headers: { Authorization: `Bearer ${who.token}` }, body: form });
    return res.status;
  };
  const logoSeenBy = async (who) => good(await call(who, "GET", "/api/admin/profile"), "profile").admin.company.logoUrl;
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  assert.strictEqual(await logo(a.owner, PNG), 403, "never through BuzingBee's panel");
  assert.strictEqual(await logo(boss, "not a picture"), 400);
  assert.strictEqual(await logo(boss, "<svg/>", "image/svg+xml"), 400);
  assert.strictEqual(await logoSeenBy(a.owner), "", "none yet: their name shows");
  assert.strictEqual(await logo(boss, PNG), 200);
  assert.ok((await logoSeenBy(a.owner)).startsWith("data:image/png;base64,"), "seen at once");
  assert.strictEqual(await logoSeenBy(b.owner), "", "never another client's");
  good(await call(boss, "DELETE", `/api/companies/${ids.AAA}/logo`), "remove the logo");
  assert.strictEqual(await logoSeenBy(a.owner), "");
  const OWN = "/api/crm/company/logo";
  assert.deepStrictEqual([await logo(a.owner, "not a picture", "image/png", OWN), await logo(boss, PNG, "image/png", OWN), await logo(a.owner, PNG, "image/png", OWN)], [400, 403, 200]);
  assert.ok((await logoSeenBy(a.owner)).startsWith("data:image/png"), "the owner's own");
  assert.strictEqual(await logoSeenBy(b.owner), "", "theirs only");
  good(await call(a.owner, "DELETE", OWN), "the owner removes it");
  assert.strictEqual(await logoSeenBy(a.owner), "");

  // The CRM's Dashboard: each person's own, and the owner's default for that company only
  const layout = async (who) => good(await call(who, "GET", "/api/crm/dashboard"), "a CRM dashboard").widgets;
  const setLayout = (who, body) => call(who, "PUT", "/api/crm/dashboard/widgets", body);
  const atFirst = await layout(a.owner);
  assert.deepStrictEqual([atFirst.mine, atFirst.standard.length], [null, 13]);
  good(await setLayout(a.owner, { widgets: ["won", "open", "won"] }), "their own");
  assert.deepStrictEqual((await layout(a.owner)).mine, ["won", "open"]);
  good(await setLayout(a.owner, { widgets: ["stages"], everyone: true }), "for everyone");
  good(await setLayout(b.owner, { widgets: ["won:l", "stages:s", "won"] }), "with sizes");
  assert.deepStrictEqual((await layout(b.owner)).mine, ["won:l", "stages:s"]);
  assert.strictEqual((await setLayout(b.owner, { widgets: ["won:xl"] })).status, 400);
  good(await call(a.owner, "POST", "/api/crm/support", { topic: "How do I", message: "Add a stage?" }), "asks for help");
  assert.strictEqual((await call(a.owner, "POST", "/api/crm/support", { topic: "How do I" })).status, 400);
  const helpAsked = await require("../models/Enquiry").findOneAndDelete({ source: "crm" }).lean();
  assert.ok(helpAsked.service === "support" && helpAsked.status === "new" && helpAsked.message.includes("Add a stage?"), "where BuzingBee looks");
  const [forA, forB] = [await layout(a.owner), await layout(b.owner)];
  assert.deepStrictEqual([forA, forB.standard.length], [{ mine: null, standard: ["stages"] }, 13], "never another client's");
  assert.deepStrictEqual([(await setLayout(a.owner, { widgets: ["finance"] })).status, (await setLayout(boss, { widgets: ["won"] })).status], [400, 403]);

  // The first page of BuzingBee's panel: each part only for those who may open its page
  const Analytics = require("../models/Analytics");
  const Enquiry = require("../models/Enquiry");
  const DAY = 86400000;
  const ago = (days) => new Date(Date.now() - days * DAY);
  const see = (ip, page, days) => ({ website: "buzingbee", device: "mobile", ipAddress: ip, page, eventDate: ago(days) });
  await Analytics.collection.insertMany([see("1", "/", 0), see("1", "/pricing", 0), see("2", "/", 2), see("2", "/", 9), see("3", "/", 40)]);
  const wrote = { site: "buzingbee", name: "x", email: "x@x.test", status: "new", service: "seo" };
  await Enquiry.collection.insertMany([{ ...wrote, createdAt: ago(1) }, { ...wrote, createdAt: ago(20) }, { ...wrote, createdAt: ago(90) }]);
  // Something to do for each: an expense, a draft, a bill; a missed follow-up and a leave are the CRM's
  await Lead.collection.updateOne({ _id: new mongoose.Types.ObjectId(String(a.lead._id)) }, { $set: { nextFollowUpAt: ago(1) } });
  const raw = (name, doc) => mongoose.connection.collection(name).insertOne(doc);
  await raw("expenses", { title: "x", amount: 1, status: "pending" });
  await raw("leaves", { admin: teleId, date: "2026-01-01", status: "pending" });
  await raw("blogs", { title: "x", site: "buzingbee", status: "draft" });
  await raw("invoices", { number: "X", status: "sent", total: 10, amountPaid: 4, dueDate: ago(1) });
  await raw("invoices", { number: "Y", status: "paid", total: 10, amountPaid: 10, dueDate: ago(1) });
  const first = good(await call(boss, "GET", "/api/analytics/home"), "dashboard");
  const waits = Object.fromEntries(first.waiting.map((w) => [w.key, w.n]));
  assert.deepStrictEqual(waits, { overdue: 1, enquiries: 3, expenses: 1, drafts: 1 });
  assert.ok(!/AAA-SECRET|BBB-SECRET/.test(JSON.stringify(first)), "nothing of a client");
  assert.deepStrictEqual([first.enquiries.total, first.enquiries.before], [3, 2]);
  assert.deepStrictEqual([first.traffic.total, first.traffic.before], [3, 1]);
  const plainId = new mongoose.Types.ObjectId();
  await Admin.collection.insertOne({ _id: plainId, username: "Plain", email: "plain@home.test", role: "team", access: { analytics: false } });
  const less = good(await call({ token: tokenFor(plainId) }, "GET", "/api/analytics/home"), "a team member's dashboard");
  assert.deepStrictEqual(Object.keys(less).filter((k) => less[k] && k !== "success"), ["enquiries", "waiting", "widgets"], "nothing they could not open");
  assert.deepStrictEqual(less.waiting.map((w) => w.key), ["enquiries"], "nor hear of it");
  assert.strictEqual((await call(a.owner, "GET", "/api/analytics/home")).status, 403, "not for clients");
  // BuzingBee's own roles: the first visit makes a set to start from, which changes nobody
  const roleList = async () => good(await call(boss, "GET", "/api/admin/roles"), "roles").roles;
  assert.deepStrictEqual((await roleList()).map((r) => [r.name, r.people]).slice(0, 3), [["Admin", 0], ["Manager", 0], ["Accounts", 0]]);
  const mayDo = async (who, path) => (await call(who, "GET", path)).status !== 403;
  const plainToken = { token: tokenFor(plainId) };
  assert.ok(await mayDo(plainToken, "/api/finance/invoices"), "the older switches still say");
  const desk = good(await call(boss, "POST", "/api/admin/roles", { name: "Desk", portal: "team", permissions: ["enquiries.update"] }), "a role").id;
  assert.strictEqual((await call(boss, "POST", "/api/admin/roles", { name: "desk", permissions: ["blogs.read"] })).status, 400, "one of a name");
  assert.strictEqual((await call(boss, "POST", "/api/admin/roles", { name: "Empty", permissions: [] })).status, 400);
  good(await call(boss, "PATCH", `/api/admin/users/${plainId}`, { roleId: desk }), "give it");
  assert.deepStrictEqual([await mayDo(plainToken, "/api/enquiries"), await mayDo(plainToken, "/api/finance/invoices")], [true, false]);
  good(await call(boss, "PUT", `/api/admin/roles/${desk}`, { name: "Desk", portal: "team", permissions: ["blogs.read"] }), "change it");
  assert.deepStrictEqual([await mayDo(plainToken, "/api/enquiries"), await mayDo(plainToken, "/api/blog/stats")], [false, true], "its people follow at once");
  assert.strictEqual((await call(boss, "DELETE", `/api/admin/roles/${desk}`)).status, 400, "someone has it");
  assert.strictEqual((await call(plainToken, "PATCH", `/api/admin/users/${plainId}`, { permissions: ["leads.delete"] })).status, 403, "nobody gives themselves more");
  assert.strictEqual((await call(boss, "PATCH", `/api/admin/users/${a.ownerId}`, { roleId: desk })).status, 404, "a client's people are not ours to change");
  await Admin.collection.updateOne({ _id: plainId }, { $set: { officeRole: null }, $unset: { permissions: 1, ownPermissions: 1 } });
  forgetEveryone();
  good(await call(boss, "DELETE", `/api/admin/roles/${desk}`), "nobody has it now");

  // a role from when the panel had leads still names them: shown and given without
  const oldRole = await raw("officeroles", { name: "Old sales", portal: "team", permissions: ["leads.read", "telecallers.read", "enquiries.read"] });
  assert.deepStrictEqual((await roleList()).find((r) => r.name === "Old sales").permissions, ["enquiries.read"]);
  good(await call(boss, "PATCH", `/api/admin/users/${plainId}`, { roleId: String(oldRole.insertedId) }), "give the old one");
  assert.deepStrictEqual([await mayDo(plainToken, "/api/enquiries"), await mayDo(plainToken, "/api/leads"), await mayDo(plainToken, "/api/mobile/admin/telecallers")], [true, false, false]);
  await Admin.collection.updateOne({ _id: plainId }, { $set: { officeRole: null }, $unset: { permissions: 1, ownPermissions: 1 } });
  forgetEveryone();

  // Each arranges their own dashboard; the super admin also the one everybody else has
  const plain = { token: tokenFor(plainId) };
  const arrange = (who, body) => call(who, "PUT", "/api/analytics/home/widgets", body);
  const widgetsOf = async (who) => good(await call(who, "GET", "/api/analytics/home"), "dashboard").widgets;
  assert.deepStrictEqual([first.widgets.mine, first.widgets.standard.length], [null, 7]);
  good(await arrange(plain, { widgets: ["blogs", "enquiries", "blogs"] }), "own dashboard");
  assert.deepStrictEqual([(await widgetsOf(plain)).mine, (await widgetsOf(boss)).mine], [["blogs", "enquiries"], null]);
  good(await arrange(boss, { widgets: ["waiting"], everyone: true }), "the default");
  assert.deepStrictEqual(await widgetsOf(plain), { mine: ["blogs", "enquiries"], standard: ["waiting"] }, "their own stays");
  good(await arrange(plain, { widgets: null }), "back to the default");
  assert.deepStrictEqual(await widgetsOf(plain), { mine: null, standard: ["waiting"] });
  good(await arrange(plain, { widgets: [] }), "an empty one");
  assert.deepStrictEqual((await widgetsOf(plain)).mine, []);
  // a layout with widgets the panel had before: they are gone, the rest stays in its order
  await Admin.collection.updateOne({ _id: plainId }, { $set: { dashboard: ["leads", "funnel", "crmFunnel", "waiting", "-newest"] } });
  assert.deepStrictEqual((await widgetsOf(plain)).mine, ["waiting"]);
  const no = await Promise.all([arrange(plain, { widgets: ["blogs"], everyone: true }), arrange(plain, { widgets: ["leads"] }), arrange(boss, { widgets: null, everyone: true }), arrange(a.owner, { widgets: ["leads"] })]);
  assert.deepStrictEqual(no.map((r) => r.status), [403, 400, 400, 403]);
  // Website analytics: each day's numbers add up to the total
  const web = good(await call(boss, "GET", "/api/analytics/summary?website=buzingbee&days=30"), "website analytics");
  const added = (key) => web.daily.reduce((s, d) => s + d[key], 0);
  assert.deepStrictEqual([web.now.enquiries, web.now.views], [2, 4]);
  assert.deepStrictEqual([added("enquiries"), added("views")], [2, 4]);

  // The website's messages by form; support is counted apart, as it is no lead
  await Enquiry.collection.insertMany([{ ...wrote, service: "support", createdAt: ago(1) }, { ...wrote, source: "audit-popup", status: "read", createdAt: ago(1) }]);
  const sums = good(await call(boss, "GET", "/api/enquiries/stats"), "enquiries");
  assert.deepStrictEqual([sums.total, sums.support, sums.from], [5, 1, { contact: 3, support: 1, audit: 1, call: 0 }]);
  const asks = async (from) => good(await call(boss, "GET", `/api/enquiries?from=${from}`), "enquiries").enquiries;
  assert.deepStrictEqual([(await asks("support")).length, (await asks("contact")).length, (await asks("nonsense")).length], [1, 3, 5]);

  // The top bar's search
  const find = async (who, q) => good(await call(who, "GET", `/api/leads?search=${encodeURIComponent(q)}`), "search").leads.map((l) => l.leadId);
  assert.deepStrictEqual([await find(a.owner, ".*"), (await find(a.owner, "secret")).length], [[], 1]);

  // Deleting a phone: its calls stay, and the telecaller it was allotted to can call from another one
  const allotted = () => inCompany(ids.AAA, () => Admin.findById(a.tele).select("telecaller").lean());
  await inCompany(ids.AAA, () => Admin.updateOne({ _id: a.tele }, { $set: { "telecaller.device": a.device, "telecaller.simId": "1" } }));
  assert.strictEqual((await call(a.sales, "DELETE", `/api/mobile/admin/devices/${a.device}`)).status, 403, "needs access to phones");
  good(await call(a.owner, "DELETE", `/api/mobile/admin/devices/${a.device}`), "delete a phone");
  assert.strictEqual((await call(a.owner, "DELETE", `/api/mobile/admin/devices/${a.device}`)).status, 404, "already gone");
  assert.deepStrictEqual([(await allotted()).telecaller.device, (await allotted()).telecaller.simId], [null, ""], "allotment cleared");
  assert.ok(await inCompany(ids.AAA, () => CallRecord.exists({ _id: a.call })), "its calls stay");
  assert.strictEqual(good(await call(a.owner, "GET", "/api/mobile/admin/devices"), "phones").devices.length, 0);

  // ---- 8. The plan's limits, and what happens when it ends ----
  for (let i = 0; i < 4; i += 1) good(await call(a.owner, "POST", "/api/mobile/admin/telecallers", { username: `Caller ${i}`, email: `c${i}@aaa.test` }), "telecaller");
  assert.strictEqual((await call(a.owner, "POST", "/api/mobile/admin/telecallers", { username: "Sixth", email: "c6@aaa.test" })).status, 400, "5 telecallers");
  good(await call(a.owner, "POST", "/api/crm/team", { name: "Third", email: "t@aaa.test", phone: "9888888881", roleId: adminRole._id }), "third login");
  assert.strictEqual((await call(a.owner, "POST", "/api/crm/team", { name: "Fourth", email: "u@aaa.test", phone: "9888888882", roleId: adminRole._id })).status, 400, "3 office logins");
  // someone removed: a lead they shared is the other's now, one of their own goes to who removed them
  const third = (await teamOf(a.owner)).find((p) => p.name === "Third").id;
  const theirsToo = [{ owner: third, partner: a.tele }, { owner: a.tele, partner: third }, { owner: third }];
  const sharedIds = [];
  for (const who of theirsToo) {
    const { _id } = good(await call(a.owner, "POST", "/api/leads", { businessName: "Leaver", owner: who.owner }), "their lead").lead;
    if (who.partner) good(await call(a.owner, "PUT", `/api/leads/${_id}`, { partner: who.partner }), "shared");
    sharedIds.push(_id);
  }
  assert.strictEqual(good(await call(a.owner, "DELETE", `/api/crm/team/${third}`), "removed").movedLeads, 1);
  const after = await inCompany(ids.AAA, () => Promise.all(sharedIds.map((id) => Lead.findById(id).lean())));
  assert.deepStrictEqual(after.map((l) => [String(l.owner), l.partner]), [[String(a.tele), null], [String(a.tele), null], [String(a.ownerId), null]]);
  good(await call(boss, "POST", `/api/companies/${ids.AAA}/purchase`, { extraTelecallers: 1 }), "one more telecaller");
  good(await call(a.owner, "POST", "/api/mobile/admin/telecallers", { username: "Sixth", email: "c6@aaa.test" }), "sixth");

  const ends = async (days) => { await Company.updateOne({ _id: ids.AAA }, { endsAt: new Date(Date.now() - days * 86400000) }); forgetEveryone(); };
  await ends(3);
  good(await call(a.owner, "POST", "/api/leads", { businessName: "In the week of grace" }), "grace");
  await ends(8);
  assert.strictEqual((await call(a.owner, "POST", "/api/leads", { businessName: "Late" })).status, 402);
  good(await call(a.owner, "GET", "/api/leads"), "still readable");
  good(await call(boss, "POST", `/api/companies/${ids.AAA}/purchase`, { months: 1 }), "renew");
  good(await call(a.owner, "POST", "/api/leads", { businessName: "Back" }), "renewed");
  // the demo panel: only the one marked, only by BuzingBee
  const isDemo = async (who) => good(await call(who, "GET", "/api/admin/profile"), "profile").admin.company.demo;
  assert.strictEqual(await isDemo(a.owner), false, "no client is a demo by itself");
  assert.strictEqual((await call(a.owner, "PATCH", `/api/companies/${ids.AAA}`, { demo: true })).status, 403);
  good(await call(boss, "PATCH", `/api/companies/${ids.AAA}`, { demo: true }), "make it the demo");
  assert.deepStrictEqual([await isDemo(a.owner), await isDemo(b.owner)], [true, false]);
  // its example data: only there, twice is not double, and it goes without anything else
  const count = (company) => acrossCompanies(() => Promise.all([Lead, CallRecord, Admin, Device, WebForm].map((M) => M.countDocuments({ company })))).then(String);
  const examples = (id) => call(boss, "POST", `/api/companies/${id}/examples`);
  const [hadA, hadB] = [await count(ids.AAA), await count(ids.BBB)];
  assert.strictEqual((await examples(ids.BBB)).status, 400, "never in a real client");
  assert.strictEqual((await call(a.owner, "POST", `/api/companies/${ids.AAA}/examples`)).status, 403);
  const { made } = good(await examples(ids.AAA), "fill the demo");
  const filled = await count(ids.AAA);
  good(await examples(ids.AAA), "fill it again");
  assert.strictEqual(await count(ids.AAA), filled, "the old ones went");
  const board = good(await call(a.owner, "GET", "/api/crm/dashboard"), "its dashboard");
  for (const key of ["newToday", "dueToday", "late", "calls", "answered", "won", "wonValue"]) assert.ok(board[key] > 0, `${key} has something`);
  const graphs = good(await call(a.owner, "GET", "/api/crm/analytics?days=30"), "its graphs");
  assert.ok(made.leads > 50 && made.calls > 200 && graphs.now.leads > graphs.before.leads && graphs.sources.length > 2);
  const { forms: itsForms } = good(await call(a.owner, "GET", "/api/crm/forms"), "its forms");
  assert.ok(itsForms.filter((f) => f.received > 0 && f.fields.length >= 2).length >= 4, "forms and an API, with their questions");
  const fakes = await acrossCompanies(() => Lead.find({ example: true }).lean());
  assert.ok(fakes.every((l) => String(l.company) === ids.AAA && /^5/.test(l.phone) && l.createdAt <= new Date() && (!l.wonAt || l.wonAt >= l.createdAt)), "nobody's number, no odd dates");
  // one made by hand and given to an example telecaller stays
  await inCompany(ids.AAA, () => Lead.updateOne({ _id: a.lead._id }, { $set: { owner: fakes[0].owner } }));
  good(await call(boss, "PATCH", `/api/companies/${ids.AAA}`, { demo: false }), "and back");
  assert.deepStrictEqual([await count(ids.AAA), await count(ids.BBB)], [hadA, hadB], "only the examples went");
  assert.strictEqual((await inCompany(ids.AAA, () => Lead.findById(a.lead._id).lean())).owner, null);
  assert.strictEqual(await isDemo(a.owner), false);

  good(await call(boss, "PATCH", `/api/companies/${ids.AAA}`, { paused: true }), "pause");
  assert.strictEqual((await call(a.owner, "GET", "/api/leads")).status, 403);
  good(await call(b.owner, "GET", "/api/leads"), "B is not touched by A's pause");

  // Money taken by hand: with a new plan, or later on its bill
  const buy = (body) => call(boss, "POST", `/api/companies/${ids.AAA}/purchase`, body);
  const billsOf = async (id) => good(await call(boss, "GET", `/api/companies/${id}`), "a client").bills;
  const had = (await billsOf(ids.AAA)).length;
  for (const paid of [{ method: "card" }, "cash", { method: "cash", paidOn: "2999-01-01" }]) assert.strictEqual((await buy({ months: 1, paid })).status, 400);
  assert.strictEqual((await billsOf(ids.AAA)).length, had, "a wrong payment makes no bill");
  good(await buy({ whatsappSetup: true, paid: { method: "cash" } }), "setup, paid in cash");
  assert.strictEqual((await call(a.owner, "GET", "/api/leads")).status, 403, "setup work alone does not end a pause");
  good(await buy({ months: 1, paid: { method: "online", reference: " UTR 1 " } }), "renew, paid online");
  good(await call(a.owner, "GET", "/api/leads"), "paid for: they work again");
  good(await buy({ months: 1 }), "renew, pays later");
  const [later, online, cash] = await billsOf(ids.AAA);
  assert.deepStrictEqual([later, online, cash].map((x) => [x.method, x.reference, Boolean(x.paidOn)]), [["", "", false], ["online", "UTR 1", true], ["cash", "", true]]);
  const pay = (body) => call(boss, "POST", `/api/companies/${ids.AAA}/bills/${later.id}/paid`, body);
  assert.strictEqual((await pay({ method: "" })).status, 400);
  good(await call(boss, "PATCH", `/api/companies/${ids.AAA}`, { paused: true }), "paused until they pay");
  good(await pay({ method: "cash" }), "paid later, in cash");
  good(await call(a.owner, "GET", "/api/leads"), "paid: they work again");
  assert.strictEqual((await pay({ method: "cash" })).status, 404, "only once");
  assert.strictEqual((await call(a.owner, "POST", `/api/companies/${ids.AAA}/bills/${later.id}/paid`, { method: "cash" })).status, 403, "never by the client");
  const born = good(await call(boss, "POST", "/api/companies", { name: "Paid Co", owner: { name: "Paid Owner", phone: "9888888890", email: "paid@co.test" }, plan: "start", months: 3, paid: { method: "cash" } }), "onboard, paid");
  assert.deepStrictEqual((await billsOf(born.id)).map((x) => [x.method, Boolean(x.paidOn)]), [["cash", true]]);

  // The owner sees their own plan and invoices, and says who these are made out to
  await CompanyBill.collection.updateMany({}, { $unset: { number: 1 } }); // from before there were numbers
  const planOf = async (who) => good(await call(who, "GET", "/api/crm/company"), "my plan");
  const [myPlan] = await Promise.all([a, b, a].map((w) => planOf(w.owner))); // at once: no number is skipped
  const theirBills = await CompanyBill.find().sort({ createdAt: 1 }).lean();
  assert.deepStrictEqual(theirBills.map((x) => Number(x.number.slice(-4))), theirBills.map((_, i) => i + theirBills[0].number.slice(-4) * 1), "one after the other, oldest first");
  assert.deepStrictEqual(myPlan.invoices.map((x) => x.id), (await billsOf(ids.AAA)).map((x) => x.id), "all of theirs and nobody else's");
  assert.ok(!/byName|paidByName|"notes"|"own"|-SECRET/.test(JSON.stringify([myPlan.invoices, myPlan.company])), "nothing BuzingBee keeps to itself");
  // what an invoice prints adds up, line by line, and says which months it is for
  for (const x of myPlan.invoices) {
    assert.ok(x.lines.every((l) => l.qty >= 1 && l.qty * l.rate === l.amount), JSON.stringify(x.lines));
    if (x.months) assert.ok(new Date(x.from) < new Date(x.until), "its months");
  }
  assert.strictEqual(String(myPlan.invoices.find((x) => x.months).until), String(myPlan.company.endsAt), "the newest one runs until the plan ends");
  const { priced } = require("../services/crmPlans");
  assert.deepStrictEqual(
    [["Startup plan, 3 months", 5400, 3], ["Start plan, 3 months", 5400, 3], ["2 extra telecallers, 3 months", 3000, 3], ["Telecaller setup", 1800, 0], ["3 WhatsApp templates", 6000, 0]].map(([label, amount, months]) => priced({ label, amount }, months)).map((l) => [l.qty, l.rate]),
    [[3, 1800], [3, 1800], [2, 1500], [1, 1800], [3, 2000]],
  );
  const first3 = myPlan.plans.find((p) => p.key === "start").terms.find((t) => t.months === 3);
  const asked3 = good(await call(boss, "POST", "/api/companies/quote", { months: 3, extraTelecallers: myPlan.extra.count }), "a quote").quote;
  assert.deepStrictEqual([first3.total, new Date(first3.until) > new Date(myPlan.company.endsAt)], [asked3.total, true], "the price BuzingBee would bill");
  // a bigger plan: what they see is what they are billed, from today, and nobody else's plan moves
  {
    const up = (body) => call(boss, "POST", `/api/companies/${ids.AAA}/purchase`, { plan: "boost", months: 6, ...body });
    const planRow = async () => Company.findById(ids.AAA).lean();
    const owed = await CompanyBill.find({ company: ids.AAA, months: { $gt: 0 }, paidOn: null }).distinct("_id");
    if (owed.length) {
      assert.strictEqual((await up()).status, 400, "not while the running plan isn't paid");
      await CompanyBill.updateMany({ _id: owed }, { paidOn: new Date(), method: "cash" });
    }
    const before = await planRow();
    const offer = (await planOf(a.owner)).plans.find((p) => p.key === "boost").terms.find((t) => t.months === 6);
    good(await up({ paid: { method: "cash" } }), "Boost Up");
    const after = await planRow();
    const upBill = await CompanyBill.findOne({ company: ids.AAA }).sort({ createdAt: -1 }).lean();
    assert.ok(offer.bill.total < offer.total && Math.abs(upBill.total - offer.bill.total) <= 2, "the days left came off");
    assert.deepStrictEqual([after.plan, after.telecallers, after.officeLogins, after.startsAt > before.startsAt], ["boost", 10, 5, true]);
    assert.strictEqual((await up({ plan: "start" })).status, 400, "a smaller plan waits");
    assert.strictEqual((await up({ plan: "gold" })).status, 400);
    assert.strictEqual((await Company.findById(ids.BBB).lean()).plan, "start");
    await Company.replaceOne({ _id: ids.AAA }, before);
    await CompanyBill.deleteOne({ _id: upBill._id });
    if (owed.length) await CompanyBill.updateMany({ _id: owed }, { paidOn: null, method: "" });
  }
  const given = theirBills.map((x) => x.number);
  await planOf(a.owner);
  assert.deepStrictEqual((await CompanyBill.find().sort({ createdAt: 1 }).lean()).map((x) => x.number), given, "a number never changes");
  const bill2 = (body, who = a.owner) => call(who, "PUT", "/api/crm/company/billing", body);
  for (const wrong of [{ name: "" }, { name: "A", gstin: "20ABC" }, { name: "A", gstin: "20ABCDE1234F1Z5" }, { name: { $ne: 1 } }]) assert.strictEqual((await bill2(wrong)).status, 400);
  const details = { name: "AAA Traders", gstin: "20ABCDE1234F1Z5", address: "Bank More", state: "Jharkhand" };
  good(await bill2({ ...details, gstin: details.gstin.toLowerCase(), plan: "trial", company: ids.BBB }), "billing details");
  assert.deepStrictEqual([(await planOf(a.owner)).company.billing, (await planOf(b.owner)).company.billing.gstin], [details, ""]);
  assert.strictEqual((await planOf(a.owner)).company.plan, "start", "only the billing details change");
  for (const who of [boss, { token: tokenFor(a.tele) }]) assert.deepStrictEqual([(await bill2(details, who)).status, (await call(who, "GET", "/api/crm/company")).status], [403, 403]);

  // BuzingBee takes the CRM itself: a client like the others, with the same bill, always paid in cash
  const ours = { ...client("OWN", 3), own: true };
  assert.strictEqual((await call(boss, "POST", "/api/companies", { ...ours, plan: "trial", trialDays: 7 })).status, 400, "never free");
  assert.strictEqual((await call(boss, "POST", "/api/companies", { ...ours, owner: { ...ours.owner, email: Admin.SUPER_EMAIL } })).status, 400, "a login of its own");
  const oursId = good(await call(boss, "POST", "/api/companies", ours), "onboard our own").id;
  good(await call(boss, "POST", `/api/companies/${oursId}/purchase`, { months: 1, paid: { method: "online" } }), "renew our own");
  assert.deepStrictEqual((await billsOf(oursId)).map((x) => [x.total, x.method, Boolean(x.paidOn)]), [[2360, "cash", true], [bill.total, "cash", true]]);
  const ownOwner = { token: tokenFor((await inCompany(oursId, () => Admin.findOne({ isOwner: true })))._id) };
  assert.strictEqual(good(await call(ownOwner, "GET", "/api/leads"), "our own leads").leads.length, 0, "starts empty");
  assert.deepStrictEqual(good(await call(ownOwner, "GET", "/api/crm/team"), "our own team").people.map((p) => p.name), ["Rahul"], "nobody of the back office");
  assert.strictEqual((await call(ownOwner, "GET", "/api/companies")).status, 403, "nor the client list");

  // From the CRM app, a login of the back office gets nothing: not one it already had, nor on any page
  const CRM_APP = [{ "X-App": "crm" }, { Origin: "https://crm.buzingbee.com" }, { Referer: "http://team.crm.localhost:5174/dashboard/crm/leads" }];
  for (const from of CRM_APP) {
    for (const url of ["/api/leads", "/api/leads/options", "/api/admin/profile", "/api/admin/users", "/api/crm/reports", "/api/mobile/admin/telecallers"]) {
      const r = await call(boss, "GET", url, undefined, from);
      assert.deepStrictEqual([r.status, r.json.office], [401, true], `${url} from ${JSON.stringify(from)}`);
    }
    good(await call(b.owner, "GET", "/api/leads", undefined, from), "a client is let in");
  }
  for (const from of [{ Origin: "https://admin.buzingbee.com" }, { Referer: "http://super.localhost:5173/dashboard" }, { Referer: "nonsense" }]) {
    good(await call(boss, "GET", "/api/enquiries/stats", undefined, from), "BuzingBee's own panel goes on");
  }

  // ---- 9. No company set: the query fails, it never runs unfiltered ----
  await assert.rejects(async () => Lead.find(), /No company set/);
  await assert.rejects(async () => Lead.aggregate([{ $match: {} }]), /No company set/);
  await assert.rejects(async () => new Lead({ businessName: "x" }).save(), /No company set/);
  await inCompany(ids.AAA, async () => {
    await assert.rejects(async () => Lead.updateMany({}, { $set: { company: ids.BBB } }), /another company/);
    await assert.rejects(async () => Lead.aggregate([{ $lookup: { from: "admins", as: "x", pipeline: [] } }]), /other companies/);
    await assert.rejects(async () => Lead.estimatedDocumentCount(), /not separated/);
  });
  for (const tag of ["AAA", "BBB"]) {
    const [counted, summed] = await inCompany(ids[tag], () => Promise.all([Lead.countDocuments(), Lead.aggregate([{ $count: "n" }])]));
    assert.strictEqual(summed[0].n, counted, "totals count one company only");
  }
  const theirs = await inCompany(ids.BBB, () => Lead.findOne());
  await assert.rejects(async () => inCompany(ids.AAA, () => theirs.save()), /another company/);
  assert.strictEqual(await acrossCompanies(() => Lead.countDocuments({ company: HOME_ID })), 1, "BuzingBee's own lead is untouched");

  // ---- 9a. Each side is in its own database ----
  if (TWO) {
    const count = (db, name, which) => db.collection(name).countDocuments(which);
    const clients = { company: { $nin: [HOME_ID, null] } };
    for (const name of ["leads", "callrecords", "devices", "recordings", "calltasks", "telecallerdocuments", "companies", "companybills"]) {
      assert.strictEqual(await count(mongoose.connection, name, {}), 0, `${name} are the CRM's only`);
    }
    for (const name of ["admins", "roles", "auditlogs"]) assert.strictEqual(await count(mongoose.connection, name, clients), 0, `no client's ${name} in BuzingBee's`);
    assert.strictEqual(await count(crmDb, "admins", { company: { $in: [HOME_ID, null] } }), 0, "none of BuzingBee's people in the CRM's");
    assert.deepStrictEqual([await count(mongoose.connection, "settings", { key: /:/ }), await count(crmDb, "settings", { key: "main" })], [0, 0]);
    assert.ok((await count(crmDb, "admins", {})) > 4 && (await count(crmDb, "settings", {})) > 1 && (await count(mongoose.connection, "admins", {})) > 1, "and both have theirs");
    // one address, one account, whichever side it is on; and each signs in to its own
    const { inEither } = require("../utils/tenant");
    assert.strictEqual(await inCompany(HOME_ID, () => Admin.taken({ username: "New", email: "owner@aaa.test" })), "This email already has an account");
    assert.strictEqual(await inCompany(ids.AAA, () => Admin.taken({ username: "New", email: Admin.SUPER_EMAIL })), "This email already has an account");
    assert.deepStrictEqual((await inEither(() => Admin.find({ email: { $in: ["owner@aaa.test", Admin.SUPER_EMAIL] } }))).map((p) => p.email), [Admin.SUPER_EMAIL, "owner@aaa.test"]);
    server.close();
    console.log(`companyIsolation.check, two databases: ok (${tried} requests with another company's ids)`);
    return;
  }

  // The move from one database to two: all of the clients', nothing of BuzingBee's, and again later
  const { copy } = require("../utils/moveCrm");
  // an address without a database's name must not open Mongo's empty "test"
  for (const bare of ["mongodb://u:p@h:1", "mongodb://u:p@h:1/", "mongodb://u:p@h:1/?authSource=admin", "mongodb+srv://u:p@h/?a=b"]) assert.deepStrictEqual(crmName(bare), { dbName: "buzingbee_crm" }, bare);
  for (const named of ["mongodb://u:p@h:1/mine?authSource=admin", "mongodb+srv://u:p@h/mine"]) assert.deepStrictEqual(crmName(named), {}, named);
  const target = mongoose.connection.useDb(`${mongoose.connection.name}_moved`);
  await target.dropDatabase();
  const planned = await copy(mongoose.connection, target, { apply: false });
  assert.strictEqual(await target.collection("leads").countDocuments(), 0, "counting changes nothing");
  assert.deepStrictEqual(await copy(mongoose.connection, target, { apply: true }), planned);
  assert.ok(planned.leads.clients > 1 && planned.admins.clients > 4 && planned.companies.clients > 2 && planned.settings.clients > 1 && planned.counters.clients > 1);
  assert.ok(!/HOME-SECRET|home\.test/.test(JSON.stringify(await Promise.all(["leads", "admins"].map((c) => target.collection(c).find().toArray())))), "nobody of the back office");
  const left = async () => Object.values(await copy(mongoose.connection, target, { apply: true })).reduce((n, r) => n + r.toCopy, 0);
  assert.strictEqual(await left(), 0, "all there");
  await target.collection("leads").updateOne({ leadId: "L001" }, { $set: { businessName: "Changed in the CRM", updatedAt: new Date() } });
  assert.strictEqual(await left(), 0, "a newer one in the CRM is kept");
  await inCompany(ids.BBB, () => Lead.updateOne({ leadId: "L001" }, { $set: { city: "Dhanbad" } }));
  assert.strictEqual(await left(), 1, "what changed since comes along");
  await target.dropDatabase();

  // ---- 9b. What the back office had goes to BuzingBee's own CRM, whole ----
  const { createLeadFromEnquiry } = require("../services/enquiryToLead");
  const move = require("../utils/leadsToOwnCrm").run;
  await inCompany(ids.BBB, () => Lead.updateOne({ _id: theirs._id }, { $set: { phone: "+91 90000 77777" } })); // the same person at another client
  const asking = (n) => createLeadFromEnquiry({ _id: new mongoose.Types.ObjectId(), name: `Web ${n}`, email: "w@x.test", phone: `900007777${n}`, service: "seo", message: "Hello" });
  const web1 = await asking(7);
  assert.deepStrictEqual([...web1.services], ["other"], "a service that isn't on their list");
  assert.deepStrictEqual([String(web1.company), web1.leadId, web1.owner ?? null], [String(oursId), "L001", null], "a new enquiry is a lead there already");
  await Lead.collection.insertOne({ leadId: "BB009", businessName: "Office's", stage: "new", dealStatus: "open", owner: superId, source: "ads", activities: [], updatedAt: old.updatedAt, company: HOME_ID });
  await mongoose.connection.collection("settings").updateOne({ key: "main" }, { $set: { "leadOptions.sources": [{ value: "website", label: "Website" }, { value: "ads", label: "Ads" }] } }, { upsert: true });
  await mongoose.connection.collection("counters").updateOne({ key: "lead" }, { $set: { seq: 40 } });
  await raw("callrecords", { admin: teleId, phone: "9111111111", direction: "outbound", startedAt: new Date(), company: HOME_ID });
  const others = async () => JSON.stringify(await Promise.all(["leads", "admins", "callrecords", "settings"].map((c) => mongoose.connection.collection(c).find({ company: { $in: [new mongoose.Types.ObjectId(ids.AAA), new mongoose.Types.ObjectId(ids.BBB)] } }).sort({ _id: 1 }).toArray())));
  const untouched = await others();
  const plan = await move({ apply: false });
  assert.deepStrictEqual([plan.leads, plan.telecallers, plan.callrecords], [2, ["HOME-SECRET Priya"], 1]);
  assert.strictEqual(await acrossCompanies(() => Lead.countDocuments({ company: HOME_ID })), 2, "counting changes nothing");
  assert.deepStrictEqual(await move({ apply: true }), plan);
  forgetEveryone();
  const moved = await Lead.collection.find({ company: new mongoose.Types.ObjectId(oursId) }).sort({ leadId: 1 }).toArray();
  assert.deepStrictEqual(moved.map((l) => [l.leadId, String(l.owner ?? null)]), [["BB001", String(teleId)], ["BB009", "null"], ["L001", "null"]], "a telecaller keeps theirs, the office gives them up");
  assert.deepStrictEqual([+moved[1].updatedAt, moved[1].activities.map((x) => x.note)], [+old.updatedAt, ["Was with Boss before the leads moved to the CRM."]]);
  assert.strictEqual(good(await call(ownOwner, "GET", "/api/leads"), "our leads").leads.length, 3);
  assert.deepStrictEqual(good(await call(ownOwner, "GET", "/api/mobile/admin/telecallers"), "our telecallers").telecallers.map((t) => t.username ?? t.name), ["HOME-SECRET Priya"]);
  assert.deepStrictEqual(good(await call(ownOwner, "GET", "/api/leads/options"), "our lists").options.sources.map((o) => o.value), ["website", "facebook", "google", "referral", "other", "ads"], "with what the moved ones use");
  assert.strictEqual(good(await call({ token: tokenFor(teleId) }, "GET", "/api/mobile/leads"), "the phone goes on").leads.length, 1);
  assert.strictEqual((await asking(8)).leadId, "L041", "numbers go on");
  assert.strictEqual(await others(), untouched, "no other client is touched");
  assert.deepStrictEqual(await move({ apply: true }).then((r) => [r.leads, r.telecallers]), [0, []], "nothing left the second time");

  // ---- 10. Nothing in the code goes round the separation ----
  const root = path.join(__dirname, "..");
  const files = ["controllers", "services", "middleware", "routes", "models", "utils"].flatMap((d) => fs.readdirSync(path.join(root, d)).map((f) => path.join(d, f)));
  for (const f of files.filter((x) => x.endsWith(".js") && !x.endsWith(".check.js") && !/utils\/(tenant|setUpHome|leadsToOwnCrm|moveCrm)\.js$/.test(x))) {
    const code = fs.readFileSync(path.join(root, f), "utf8");
    assert.ok(!/\b(insertMany|bulkWrite|bulkSave|estimatedDocumentCount)\(|\.collection\.|connection\.db\b/.test(code), `${f} goes round utils/tenant.js`);
  }

  server.close();
  console.log(`companyIsolation.check: ok (${tried} requests with another company's ids)`);
};

(async () => {
  const mongo = await startMongo();
  const dbName = `beeleads_check_${process.pid}`;
  try {
    process.env.MONGO_URI = `${mongo.uri}/${dbName}`;
    if (TWO) process.env.CRM_MONGO_URI = `${mongo.uri}/${dbName}_crm`;
    await connect();
    await main();
    await mongoose.connection.dropDatabase();
    if (TWO) await crmDb.dropDatabase();
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

// Run: node routes/featureAccess.check.js  (no database needed: sign-in is stubbed)
// Per-user feature switches: each feature's routes refuse users without it, and the
// role defaults keep today's behaviour (team: no Content/Users/HR; admin: everything).
const assert = require("assert");
const express = require("express");
const mongoose = require("mongoose");
// no database here: a controller reached after the check fails fast instead of waiting
mongoose.set("bufferCommands", false);
const Admin = require("../models/Admin");
const auth = require("../middleware/authMiddleware");

// stand-in for protectAdmin: role and switches come from headers, as if loaded from the account
auth.protectAdmin = (req, _res, next) => {
  const doc = { role: req.headers["x-role"], showCrm: true, access: JSON.parse(req.headers["x-access"] || "{}") };
  const access = Admin.accessFor(doc);
  req.admin = { id: "6accce58a1c5368f1a629acd", role: doc.role, access, canCrm: access.crm, showBills: access.finance };
  next();
};
auth.optionalAdmin = (_req, _res, next) => next();

const app = express();
app.use("/blog", require("./blogRoutes"));
app.use("/cs", require("./caseStudyRoutes"));
app.use("/enquiries", require("./enquiryRoutes"));
app.use("/analytics", require("./analyticsRoutes"));
app.use("/admin", require("./adminRoutes"));
app.use("/leads", require("./leadRoutes"));
// anything that gets past the access check reaches its controller, which then fails
// on the missing database (any status but 403 proves the check let it through)

const ID = "6accce58a1c5368f1a629acd";
const ROUTES = {
  content: [
    ["POST", "/blog"],
    ["POST", "/blog/add"],
    ["POST", "/blog/upload-image"],
    ["PUT", `/blog/${ID}`],
    ["DELETE", `/blog/${ID}`],
    ["POST", "/cs"],
    ["PUT", `/cs/${ID}`],
    ["DELETE", `/cs/${ID}`],
  ],
  enquiries: [
    ["GET", "/enquiries/stats"],
    ["GET", "/enquiries"],
    ["GET", `/enquiries/${ID}`],
    ["PUT", `/enquiries/${ID}`],
    ["DELETE", `/enquiries/${ID}`],
  ],
  analytics: [
    ["GET", "/analytics/overview"],
    ["GET", "/analytics/hourly"],
    ["GET", "/analytics/detailed"],
  ],
  users: [["PUT", `/admin/users/${ID}`]],
  crmSettings: [["PUT", "/leads/options"]],
  allLeads: [["DELETE", `/leads/${ID}`]],
};

(async () => {
  // the access rules themselves
  const all = Admin.accessFor({ role: "super", access: { content: false }, showBills: false });
  assert.ok(Object.values(all).every(Boolean), "super admin always has everything");
  assert.deepStrictEqual(Admin.accessFor({ role: "team" }), {
    content: false, enquiries: true, analytics: true, users: false, hr: false,
    devices: false, allLeads: false, crmSettings: false, companyClients: true, personalClients: true,
    finance: true, crm: false,
  });
  const adminAccess = Admin.accessFor({ role: "admin", showBills: false });
  assert.ok(Admin.FEATURES.every((f) => adminAccess[f]), "admins get every feature by default");
  assert.strictEqual(adminAccess.finance, false);
  assert.strictEqual(Admin.can({ role: "team" }, "allLeads"), false, "role default without loaded access");
  assert.strictEqual(Admin.can({ role: "team", access: { allLeads: true } }, "allLeads"), true);
  assert.strictEqual(Admin.accessFor({ role: "team", access: { hr: true, content: null } }).hr, true);
  assert.strictEqual(Admin.accessFor({ role: "team", access: { content: null } }).content, false, "null = role default");

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (method, path, role, access = {}) =>
    fetch(base + path, { method, headers: { "x-role": role, "x-access": JSON.stringify(access) } }).then((r) => r.status);
  try {
    for (const [feature, routes] of Object.entries(ROUTES)) {
      for (const [method, path] of routes) {
        const label = `${method} ${path}`;
        // switched off: refused, whatever the role
        assert.strictEqual(await call(method, path, "admin", { [feature]: false }), 403, `admin without ${feature}: ${label}`);
        assert.strictEqual(await call(method, path, "team", { [feature]: false }), 403, `team without ${feature}: ${label}`);
        // switched on: gets past the check, even for a team member
        assert.notStrictEqual(await call(method, path, "team", { [feature]: true }), 403, `team with ${feature}: ${label}`);
        assert.notStrictEqual(await call(method, path, "super", { [feature]: false }), 403, `super: ${label}`);
      }
    }
    // role defaults: team cannot write content or edit users unless switched on
    assert.strictEqual(await call("POST", "/blog", "team"), 403);
    assert.strictEqual(await call("PUT", `/admin/users/${ID}`, "team"), 403);
    assert.notStrictEqual(await call("GET", "/enquiries", "team"), 403);
    assert.notStrictEqual(await call("POST", "/blog", "admin"), 403);
    // HR: telecaller management follows the switch, and nobody but the super admin
    // can change their own telecaller record (salary, leaves, payslips)
    const telecallers = require("../controllers/telecallerController");
    const res = () => ({ code: 200, status(c) { this.code = c; return this; }, json() { this.headersSent = true; return this; } });
    const as = (role, access, id = ID) => ({ id, role, access: Admin.accessFor({ role, access }) });
    let r = res();
    await telecallers.listTelecallers({ admin: as("admin", { hr: false }), query: {} }, r);
    assert.strictEqual(r.code, 403, "admin without HR cannot list telecallers");
    r = res();
    await telecallers.createTelecaller({ admin: as("team", {}), body: {} }, r);
    assert.strictEqual(r.code, 403, "team without HR cannot add telecallers");
    Admin.findById = async (id) => ({ _id: id, role: "team" });
    r = res();
    await telecallers.setTelecaller({ admin: as("team", { hr: true }), params: { id: ID }, body: {} }, r);
    assert.strictEqual(r.code, 403, "a team member with HR cannot edit their own telecaller record");

    // Field phones and other people's lead tasks follow their own switches
    const mobile = require("../controllers/mobileController");
    r = res();
    await mobile.listDevices({ admin: as("admin", { devices: false }) }, r);
    assert.strictEqual(r.code, 403, "admin without Field phones cannot list phones");
    r = res();
    await mobile.listLeadTasks({ admin: as("admin", { allLeads: false }), query: {} }, r);
    assert.strictEqual(r.code, 403, "admin without All leads cannot see other people's tasks");
    const { leadScope } = mobile._internals;
    assert.deepStrictEqual(leadScope({ admin: as("admin", { allLeads: false }) }), { owner: ID });
    assert.deepStrictEqual(leadScope({ admin: as("team", { allLeads: true }) }), {});

    // Company and personal clients: the scope and the save checks
    const { clientScope } = require("../utils/billingScope");
    const scopeOf = (access) => JSON.stringify(clientScope({ admin: as("team", access) }));
    assert.ok(scopeOf({ companyClients: false }).includes('{"personal":true}'), "no company: personal only");
    assert.ok(scopeOf({ personalClients: false }).includes('{"personal":{"$ne":true}}'), "no personal: company only");
    assert.ok(!scopeOf({}).includes('{"personal":true}'), "default: both kinds");
    const client = require("../controllers/clientController");
    r = res();
    await client.createClient({ admin: as("team", { personalClients: false }), body: { personal: true } }, r);
    assert.strictEqual(r.code, 403, "cannot add a personal client without the switch");
    r = res();
    await client.createClient({ admin: as("team", { companyClients: false }), body: {} }, r);
    assert.strictEqual(r.code, 403, "cannot add a company client without the switch");

    console.log("feature access: all checks passed");
  } finally {
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

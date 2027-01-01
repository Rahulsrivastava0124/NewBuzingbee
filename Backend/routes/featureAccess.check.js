// Run: node routes/featureAccess.check.js  (no database needed: sign-in is stubbed)
// Roles and permissions: every permission on the role screen really opens (and its absence
// really closes) something on the server, and people whose access was set with the older
// on/off switches can do exactly what they could before.
const assert = require("assert");
const express = require("express");
const mongoose = require("mongoose");
// no database here: a controller reached after the check fails fast instead of waiting
mongoose.set("bufferCommands", false);
const Admin = require("../models/Admin");
const Role = require("../models/Role");
const { EVERYTHING, OFFICE, CLIENT, clean, isFinance, menuFor } = require("../utils/permissions");
const auth = require("../middleware/authMiddleware");

const ID = "6accce58a1c5368f1a629acd";
// stand-in for protectAdmin: the permissions come from a header, as if loaded from the account
auth.protectAdmin = (req, _res, next) => {
  const list = JSON.parse(req.headers["x-may"]);
  const access = { ...Object.fromEntries(list.map((p) => [p, true])), finance: list.some(isFinance) };
  req.admin = { id: ID, role: "team", access, canCrm: true, crmOnly: req.baseUrl === "/crm", showBills: access.finance };
  next();
};
auth.optionalAdmin = auth.protectAdmin;

const app = express();
for (const [at, file] of [["/blog", "blog"], ["/cs", "caseStudy"], ["/enquiries", "enquiry"], ["/analytics", "analytics"], ["/admin", "admin"], ["/leads", "lead"], ["/crm", "crm"], ["/mobile", "mobile"], ["/finance", "finance"]]) {
  app.use(at, require(`./${file}Routes`));
}
// anything that gets past the check reaches its controller, which then fails on the
// missing database (any status but 403 proves the check let it through)

const T = `/mobile/admin/telecallers/${ID}`;
const ROUTES = {
  "leads.create": ["POST /leads", "POST /mobile/leads", "POST /mobile/leads/from-call"],
  "leads.read": ["GET /crm/dashboard", "GET /leads", `GET /leads/${ID}`, "GET /leads/stats/weekly", "GET /mobile/leads", `GET /mobile/leads/${ID}`],
  "leads.update": [`PUT /leads/${ID}`, `POST /leads/${ID}/activities`, `DELETE /leads/${ID}/activities/${ID}`, `POST /mobile/leads/${ID}/outcome`],
  "leads.delete": [`DELETE /leads/${ID}`],
  "assign.update": ["GET /mobile/admin/tasks", "POST /mobile/admin/tasks", `POST /mobile/admin/tasks/${ID}/cancel`],
  "import.create": ["POST /leads/import"],
  "reports.read": ["GET /crm/analytics", "GET /crm/reports"],
  "crmSettings.update": ["PUT /leads/options", "GET /crm/forms", "POST /crm/forms", `PUT /crm/forms/${ID}`, `DELETE /crm/forms/${ID}`],
  "telecallers.create": ["POST /mobile/admin/telecallers"],
  "telecallers.read": ["GET /mobile/admin/telecallers", `GET ${T}`],
  "telecallers.update": [`PUT ${T}`],
  "telecallers.delete": [`DELETE ${T}`],
  "leaves.create": [`POST ${T}/leaves`],
  "leaves.update": [`PATCH ${T}/leaves/${ID}`],
  "leaves.delete": [`DELETE ${T}/leaves/${ID}`],
  "salary.create": [`POST ${T}/pay`],
  "papers.create": [`POST ${T}/documents`],
  "papers.read": [`GET ${T}/documents/${ID}`],
  "papers.delete": [`DELETE ${T}/documents/${ID}`],
  "devices.read": ["GET /mobile/admin/devices", `GET /mobile/admin/devices/${ID}/numbers`],
  "devices.update": [`POST /mobile/admin/devices/${ID}/revoke`, `POST /mobile/admin/devices/${ID}/restore`],
  "devices.delete": [`DELETE /mobile/admin/devices/${ID}`],
  "leadAds.read": ["GET /crm/facebook"],
  "leadAds.update": ["POST /crm/facebook/connect", `PUT /crm/facebook/${ID}`, `DELETE /crm/facebook/${ID}`],
  "whatsapp.read": ["GET /crm/whatsapp", `GET /crm/whatsapp/numbers/${ID}/health`, `GET /crm/whatsapp/numbers/${ID}/profile`],
  "whatsapp.update": ["POST /crm/whatsapp/connect", "POST /crm/whatsapp/finish", `PUT /crm/whatsapp/numbers/${ID}/main`, `PUT /crm/whatsapp/numbers/${ID}/profile`, `DELETE /crm/whatsapp/numbers/${ID}`, "PUT /crm/whatsapp/welcome", "PUT /crm/whatsapp/follow-up", "GET /crm/whatsapp/wallet", "GET /crm/whatsapp/spend", "PUT /crm/whatsapp/wallet"],
  "templates.create": ["POST /crm/whatsapp/templates", "POST /crm/whatsapp/templates/check", `PUT /crm/whatsapp/templates/${ID}`, "GET /crm/whatsapp/library", "POST /crm/whatsapp/library"],
  "templates.read": ["GET /crm/whatsapp/templates"],
  "templates.delete": [`DELETE /crm/whatsapp/templates/${ID}`],
  "messages.create": ["POST /crm/whatsapp/messages"],
  "messages.read": ["GET /crm/whatsapp/chats", "GET /crm/whatsapp/chats/:phone", `GET /crm/whatsapp/messages/${ID}/file`],
  "campaigns.create": ["POST /crm/campaigns"],
  "campaigns.read": ["GET /crm/campaigns", `GET /crm/campaigns/${ID}`],
  "campaigns.update": [`PUT /crm/campaigns/${ID}`, `POST /crm/campaigns/${ID}/stop`, `POST /crm/campaigns/${ID}/resume`],
  "campaigns.delete": [`DELETE /crm/campaigns/${ID}`],
  "invoices.create": ["POST /finance/invoices"],
  "invoices.read": ["GET /finance/invoices", `GET /finance/invoices/${ID}`, "GET /finance/payments", "GET /finance/notifications"],
  "invoices.update": [`PUT /finance/invoices/${ID}`, `POST /finance/invoices/${ID}/stop-repeat`, `POST /finance/invoices/${ID}/whatsapp`],
  "invoices.delete": [`DELETE /finance/invoices/${ID}`],
  "payments.create": [`POST /finance/invoices/${ID}/payments`],
  "payments.delete": [`DELETE /finance/payments/${ID}`],
  "expenses.create": ["POST /finance/expenses"],
  "expenses.read": ["GET /finance/expenses", `GET /finance/expenses/${ID}/invoice`],
  "expenses.update": [`PUT /finance/expenses/${ID}`, `POST /finance/expenses/${ID}/cancel`, `DELETE /finance/expenses/${ID}`, `DELETE /finance/expenses/${ID}/invoice`],
  "wallet.read": ["GET /finance/wallet"],
  "enquiries.read": ["GET /enquiries", "GET /enquiries/stats", `GET /enquiries/${ID}`],
  "enquiries.update": [`PUT /enquiries/${ID}`],
  "enquiries.delete": [`DELETE /enquiries/${ID}`],
  "blogs.create": ["POST /blog", "POST /blog/add"],
  "blogs.read": ["GET /blog/stats", "GET /blog/views/daily"],
  "blogs.update": [`PUT /blog/${ID}`],
  "blogs.delete": [`DELETE /blog/${ID}`],
  "caseStudies.create": ["POST /cs"],
  "caseStudies.read": ["GET /cs/stats"],
  "caseStudies.update": [`PUT /cs/${ID}`],
  "caseStudies.delete": [`DELETE /cs/${ID}`],
  "traffic.read": ["GET /analytics/summary", "GET /analytics/overview", "GET /analytics/hourly", "GET /analytics/detailed"],
  "users.update": [`PUT /admin/users/${ID}`],
  "team.create": ["POST /crm/team"],
  "team.read": ["GET /crm/team"],
  "team.update": [`PUT /crm/team/${ID}`],
  "team.delete": [`DELETE /crm/team/${ID}`],
  "roles.create": ["POST /crm/roles"],
  "roles.update": [`PUT /crm/roles/${ID}`],
  "roles.delete": [`DELETE /crm/roles/${ID}`],
};
// Either kind of client opens these
for (const kind of ["companyClients", "personalClients"]) {
  ROUTES[`${kind}.create`] = ["POST /finance/clients"];
  ROUTES[`${kind}.read`] = ["GET /finance/clients", `GET /finance/clients/${ID}`, `GET /finance/clients/${ID}/ledger`];
  ROUTES[`${kind}.update`] = [`PUT /finance/clients/${ID}`, `POST /finance/clients/${ID}/documents`, `DELETE /finance/clients/${ID}/documents/${ID}`];
  ROUTES[`${kind}.delete`] = [`DELETE /finance/clients/${ID}`];
}
// Checked inside a controller, below or in companyIsolation.check.js
const INSIDE = ["everyone.read", "calls.read", "leaves.read", "salary.read", "salary.update", "users.read"];

(async () => {
  // ---- the list itself
  assert.deepStrictEqual([...Object.keys(ROUTES), ...INSIDE].sort(), [...EVERYTHING].sort(), "every permission is checked somewhere, here or by name");
  assert.deepStrictEqual(clean(["leaves.update", "leaves.update", "nope", "loans.read"], "client"), ["telecallers.read", "leaves.read", "leaves.update"], "with what it needs, without what isn't one");
  assert.deepStrictEqual(clean(["blogs.create"], "client"), [], "a client's role can't hold BuzingBee's own things");
  assert.strictEqual(clean({ leads: true }, "client"), null);
  const shown = (scope) => menuFor(scope).groups.flatMap((g) => g.rows.flatMap((r) => r.actions.map((a) => `${r.key}.${a}`)));
  assert.deepStrictEqual([shown("office"), shown("client")], [OFFICE, CLIENT], "the screen shows them all");

  // ---- the older switches
  const list = (admin) => Object.keys(Admin.accessFor(admin)).filter((k) => k.includes("."));
  const rows = (admin) => [...new Set(list(admin).map((k) => k.split(".")[0]))];
  assert.deepStrictEqual(list({ role: "super", showBills: false }), OFFICE, "the super admin always has everything of BuzingBee's");
  assert.deepStrictEqual(list({ role: "admin" }), OFFICE, "so does an admin");
  assert.deepStrictEqual(rows({ role: "team" }), ["companyClients", "personalClients", "invoices", "payments", "expenses", "wallet", "enquiries", "traffic"]);
  assert.deepStrictEqual(rows({ role: "team", showBills: false }), ["enquiries", "traffic"]);
  // leads and telecallers are the CRM's: nobody of the office has them, whatever was saved before
  const CRM_ONLY = CLIENT.filter((p) => !OFFICE.includes(p));
  assert.ok(["leads.read", "reports.read", "telecallers.read", "devices.read", "crmSettings.update"].every((p) => CRM_ONLY.includes(p)));
  const older = { showCrm: true, access: { crm: true, hr: true, allLeads: true, devices: true, crmSettings: true } };
  for (const person of [{ role: "super" }, { role: "admin" }, { role: "team" }, { role: "team", permissions: CLIENT }, { role: "admin", ownPermissions: CRM_ONLY }]) {
    const all = { ...older, ...person };
    assert.deepStrictEqual([list(all).filter((p) => CRM_ONLY.includes(p)), Admin.canUseCrm(all)], [[], false], JSON.stringify(person));
  }
  assert.deepStrictEqual(
    list({ role: "team", showBills: false, showCrm: true, telecaller: { enabled: true }, access: { enquiries: false, analytics: false } }),
    ["leads.create", "leads.read", "leads.update", "everyone.read"],
    "a telecaller from before goes on in the phone app",
  );
  assert.ok(!rows({ role: "admin", showBills: false }).includes("companyClients"), "nor clients without Finance");
  assert.ok(!list({ role: "admin", access: { content: false } }).includes("blogs.read"));
  const role = (access) => list({ company: ID, role: "team", crmRole: { access } });
  assert.deepStrictEqual(role({}), ["leads.create", "leads.read", "leads.update", "import.create", "reports.read"], "a client's salesperson: their own leads");
  assert.deepStrictEqual(role(Object.fromEntries(["allLeads", "hr", "devices", "crmSettings", "users"].map((k) => [k, true]))), CLIENT);
  assert.deepStrictEqual(list({ company: ID, role: "admin", isOwner: true }), CLIENT, "the owner everything of a client's");
  assert.deepStrictEqual(list({ company: ID, role: "team", telecaller: { enabled: true } }), ["leads.create", "leads.read", "leads.update"]);
  assert.deepStrictEqual(list({ company: ID, role: "team" }), [], "someone who left");
  // ...until they get a role, and then only that
  assert.deepStrictEqual(list({ role: "admin", permissions: ["blogs.read"], access: { hr: true } }), ["blogs.read"]);
  assert.deepStrictEqual(list({ role: "admin", permissions: ["blogs.read"], ownPermissions: ["traffic.read"] }), ["traffic.read"], "their own list first");
  assert.ok(Role.STARTERS.every((r) => r.permissions.every((p) => CLIENT.includes(p))));

  // ---- the server
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (route, may) => {
    const [method, path] = route.split(" ");
    return (await fetch(base + path, { method, headers: { "x-may": JSON.stringify(may) } })).status;
  };
  try {
    // one permission's routes at a time: a Mac refuses more than 128 new connections at once
    for (const [permission, routes] of Object.entries(ROUTES)) {
      await Promise.all(
        routes.map(async (route) => {
          const without = EVERYTHING.filter((p) => !(ROUTES[p] || []).includes(route));
          assert.strictEqual(await call(route, without), 403, `${route} is open without ${permission}`);
          assert.notStrictEqual(await call(route, clean([permission], CLIENT.includes(permission) ? "client" : "office")), 403, `${route} is closed with ${permission}`);
        }),
      );
    }
    // only the super admin: roles, loans, approvals
    for (const route of ["GET /admin/roles", "POST /admin/roles", `PATCH /admin/users/${ID}`, `DELETE /admin/users/${ID}`, "GET /finance/loans", `POST /finance/expenses/${ID}/approve`, "POST /finance/wallet"]) {
      assert.strictEqual(await call(route, EVERYTHING), 403, `${route} is for the super admin`);
    }
    // several leads at once: each action by its own permission
    const lead = require("../controllers/leadController");
    const res = () => ({ code: 200, status(c) { this.code = c; return this; }, json() { this.headersSent = true; return this; } });
    for (const [action, permission] of [["stage", "leads.update"], ["assign", "assign.update"], ["delete", "leads.delete"]]) {
      for (const has of [true, false]) {
        const r = res();
        const access = { "leads.update": true, "assign.update": true, "leads.delete": true, [permission]: has };
        await lead.bulkUpdate({ admin: { id: ID, access }, body: { ids: [ID], action } }, r);
        assert.strictEqual(r.code === 403, !has, `bulk ${action} ${has ? "with" : "without"} ${permission}`);
      }
    }
    // whose leads and calls
    const { leadScope, callScope } = require("../controllers/mobileController")._internals;
    const Lead = require("../models/Lead");
    const scopes = (...may) => {
      const admin = { id: ID, access: Object.fromEntries(may.map((k) => [k, true])) };
      return [Lead.visibleTo(admin), leadScope({ admin }), callScope({ admin })].map((s) => Object.keys(s)[0] || "all");
    };
    assert.deepStrictEqual(scopes("leads.read"), ["$and", "$and", "admin"]);
    assert.deepStrictEqual(scopes("leads.read", "everyone.read"), ["all", "$and", "admin"]);
    assert.deepStrictEqual(scopes("leads.read", "calls.read"), ["$and", "$and", "all"], "hearing calls doesn't open the leads");
    assert.deepStrictEqual(scopes("leads.read", "everyone.read", "calls.read"), ["all", "all", "all"]);
    // which clients may be added
    const client = require("../controllers/clientController");
    for (const [access, body, code] of [[{ "companyClients.create": true }, { personal: true }, 403], [{ "personalClients.create": true }, {}, 403], [{ "personalClients.create": true }, { personal: true }, 400]]) {
      const r = res();
      await client.createClient({ admin: { id: ID, role: "team", access }, body }, r);
      assert.strictEqual(r.code, code, JSON.stringify([access, body]));
    }
    // nobody but the super admin changes their own telecaller record (salary, leaves, payslips)
    const telecallers = require("../controllers/telecallerController");
    Admin.findById = async (id) => ({ _id: id, role: "team" });
    const r = res();
    await telecallers.setTelecaller({ admin: { id: ID, role: "team", access: { "telecallers.update": true } }, params: { id: ID }, body: {} }, r);
    assert.strictEqual(r.code, 403, "not their own record");

    console.log(`roles and permissions: all checks passed (${EVERYTHING.length} permissions)`);
  } finally {
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

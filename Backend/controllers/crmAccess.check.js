// Run: node controllers/crmAccess.check.js  (no database needed)
// CRM access: the super admin always; everyone else as the super admin sets it
// (never set: admins on, team members off). Covers the crm.buzingbee.com sign-in portal, the /api/leads
// guard, the session cache, and the role or list of their own the super admin gives them.
const assert = require("assert");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const { getJwtSecret } = require("../config");
const OfficeRole = require("../models/OfficeRole");
const { finishLogin, setUserAccess } = require("./adminController");
const { protectAdmin, forgetAdmin } = require("../middleware/authMiddleware");
const leadRouter = require("../routes/leadRoutes");

const fakeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};
const req = (body) => ({ body, method: "POST", originalUrl: "/api/admin/login", headers: {}, ip: "127.0.0.1" });
Admin.prototype.save = async function () {
  return this;
};
let company = null;
Company.findById = () => ({ lean: async () => company });

const user = (role, extra = {}) =>
  new Admin({ username: `${role}_u`, email: `${role}@x.com`, role, phone: "", ...extra });

(async () => {
  // The rule itself
  assert.strictEqual(Admin.canUseCrm(user("super")), true);
  assert.strictEqual(Admin.canUseCrm(user("admin")), true);
  assert.strictEqual(Admin.canUseCrm(user("team")), false, "team needs the toggle");
  assert.strictEqual(Admin.canUseCrm(user("team", { showCrm: true })), true);
  assert.strictEqual(Admin.canUseCrm(null), false);
  assert.strictEqual(Admin.canUseCrm(user("admin", { access: { crm: false } })), false, "switched off for an admin");
  assert.strictEqual(Admin.canUseCrm(user("super", { access: { crm: false } })), true, "super admin is never locked out");

  // crm. portal: anyone with access signs in; team without it is refused
  const login = async (admin, portal) => {
    const res = fakeRes();
    await finishLogin(req({ portal }), res, admin);
    return res.statusCode;
  };
  assert.strictEqual(await login(user("admin"), "crm"), 200);
  assert.strictEqual(await login(user("super"), "crm"), 200);
  assert.strictEqual(await login(user("team", { showCrm: true }), "crm"), 200);
  assert.strictEqual(await login(user("team"), "crm"), 403);
  assert.strictEqual(await login(user("admin", { access: { crm: false } }), "crm"), 403);
  // Role portals still only take their own role
  assert.strictEqual(await login(user("team"), "admin"), 403);
  assert.strictEqual(await login(user("team"), "team"), 200);
  assert.strictEqual(await login(user("team"), "nope"), 400);

  // The CRM: each at their own address, and never at BuzingBee's
  company = { paused: false };
  const at = { company: "64b0000000000000000000aa" };
  const people = {
    owner: user("admin", { ...at, isOwner: true }),
    office: user("team", { ...at, crmRole: "64b0000000000000000000bb" }),
    telecaller: user("team", { ...at, telecaller: { enabled: true } }),
    formerTelecaller: user("team", { ...at, showCrm: true }),
  };
  const DOORS = { owner: ["admin.crm"], office: ["team.crm"], telecaller: ["app"], formerTelecaller: [] };
  for (const [who, doors] of Object.entries(DOORS)) {
    for (const portal of ["super", "admin", "team", "crm", "admin.crm", "team.crm", "app"]) {
      assert.strictEqual(await login(people[who], portal), doors.includes(portal) ? 200 : 403, `${who} at ${portal}`);
    }
  }
  assert.strictEqual(await login(user("super"), "admin.crm"), 200, "BuzingBee's own CRM");
  assert.strictEqual(await login(user("super"), "super.crm"), 400, "no such address");
  company = { paused: true };
  assert.strictEqual(await login(people.owner, "admin.crm"), 403, "a paused company can't sign in");
  company = null;

  // Every /api/leads route checks CRM access after sign-in
  const guard = leadRouter.stack[1].handle;
  for (const [admin, allowed] of [
    [{ canCrm: true }, true],
    [{ canCrm: false }, false],
  ]) {
    const res = fakeRes();
    let passed = false;
    guard({ admin }, res, () => (passed = true));
    assert.strictEqual(passed, allowed);
    if (!allowed) assert.strictEqual(res.statusCode, 403);
  }

  // protectAdmin works out canCrm from the account
  const member = user("team");
  Admin.findById = () => ({ select: () => ({ populate: async () => member }) });
  const token = jwt.sign({ id: member._id }, getJwtSecret());
  const signedIn = async () => {
    const r = { headers: { authorization: `Bearer ${token}` } };
    await protectAdmin(r, fakeRes(), () => {});
    return r.admin;
  };
  assert.strictEqual((await signedIn()).canCrm, false);

  // The super admin gives them a role with the CRM in it; the cached session picks it up straight away
  const roles = {};
  const role = (name, portal, permissions) => {
    const r = new OfficeRole({ name, portal, permissions });
    return ((roles[r._id] = r), String(r._id));
  };
  OfficeRole.findById = async (id) => roles[id] || null;
  const change = async (who, body) => {
    Admin.findById = async () => who;
    const res = fakeRes();
    await setUserAccess({ params: { id: String(who._id) }, body }, res);
    Admin.findById = () => ({ select: () => ({ populate: async () => who }) });
    return res;
  };
  const sales = role("Sales", "team", ["leads.read", "leads.create"]);
  const writer = role("Writer", "admin", ["blogs.read"]);
  assert.strictEqual((await change(member, {})).statusCode, 400, "nothing to change");
  assert.strictEqual((await change(member, { roleId: "nope" })).statusCode, 400, "an unknown role");
  assert.strictEqual((await change(member, { roleId: sales })).body.admin.access["leads.create"], true);
  assert.strictEqual((await signedIn()).canCrm, true);
  assert.strictEqual(Admin.can(await signedIn(), "leads.delete"), false, "only what the role has");

  // A list of their own instead of the role's, with what it needs, and back again
  assert.strictEqual((await change(member, { permissions: [] })).statusCode, 400, "an empty list would lock them out");
  assert.strictEqual((await change(member, { permissions: ["loans.read"] })).statusCode, 400, "nothing known in it");
  await change(member, { permissions: ["payments.create", "team.create"] });
  let access = Admin.accessFor(await member);
  assert.deepStrictEqual(Object.keys(access).filter((k) => access[k]).sort(), ["finance", "invoices.read", "payments.create"]);
  assert.strictEqual((await signedIn()).canCrm, false);
  await change(member, { permissions: null });
  assert.strictEqual((await signedIn()).canCrm, true, "back to the role's");

  // Another role: where they sign in follows it, and the list of their own is gone
  await change(member, { permissions: ["leads.read"] });
  await change(member, { roleId: writer });
  access = Admin.accessFor(member);
  assert.deepStrictEqual([member.role, access.crm, access["blogs.read"]], ["admin", false, true]);
  assert.strictEqual((await change(new Admin({ username: "boss", email: Admin.SUPER_EMAIL, role: "super" }), { roleId: sales })).statusCode, 400, "the super admin is pinned");

  console.log("crm access: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

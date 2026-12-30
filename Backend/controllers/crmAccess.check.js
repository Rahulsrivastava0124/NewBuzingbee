// Run: node controllers/crmAccess.check.js  (no database needed)
// CRM access: its clients' people, and of BuzingBee's own only a telecaller from before, in the
// phone app. Covers the sign-in portals, the /api/leads guard, the session cache, and the role or list of their own the super admin gives them.
const assert = require("assert");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const { getJwtSecret } = require("../config");
const OfficeRole = require("../models/OfficeRole");
const { finishLogin, setUserAccess } = require("./adminController");
const { protectAdmin } = require("../middleware/authMiddleware");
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
  for (const role of ["super", "admin", "team"]) assert.strictEqual(Admin.canUseCrm(user(role, { showCrm: true, access: { crm: true } })), false, `${role} of the office`);
  const calls = { telecaller: { enabled: true } };
  assert.strictEqual(Admin.canUseCrm(user("team", { ...calls, showCrm: true })), true);
  assert.strictEqual(Admin.canUseCrm(user("team", calls)), false, "switched off for them");
  assert.strictEqual(Admin.canUseCrm(null), false);
  const login = async (admin, portal) => {
    const res = fakeRes();
    await finishLogin(req({ portal }), res, admin);
    return res.statusCode;
  };
  // Role portals only take their own role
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
    for (const portal of ["super", "admin", "team", "admin.crm", "team.crm", "app"]) {
      assert.strictEqual(await login(people[who], portal), doors.includes(portal) ? 200 : 403, `${who} at ${portal}`);
    }
  }
  // BuzingBee's own people are no client: their panel, never the CRM app, whatever they may do
  for (const mine of [user("super"), user("admin"), user("team", { showCrm: true })]) {
    for (const portal of ["admin.crm", "team.crm"]) assert.strictEqual(await login(mine, portal), 403, `our ${mine.role} at ${portal}`);
    assert.strictEqual(await login(mine, "crm"), 400, "the panel's own leads are gone, and their address with them");
  }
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

  // The super admin gives them a role; the cached session picks it up straight away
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
  const desk = role("Desk", "team", ["enquiries.read", "leads.read"]); // saved while the panel had leads
  const writer = role("Writer", "admin", ["blogs.read"]);
  assert.strictEqual((await change(member, {})).statusCode, 400, "nothing to change");
  assert.strictEqual((await change(member, { roleId: "nope" })).statusCode, 400, "an unknown role");
  assert.strictEqual((await change(member, { roleId: desk })).body.admin.access["enquiries.read"], true);
  const now = await signedIn();
  assert.deepStrictEqual(["enquiries.read", "enquiries.delete", "leads.read"].map((p) => Admin.can(now, p)), [true, false, false], "only what the role has, and no leads");

  // A list of their own instead of the role's, with what it needs, and back again
  assert.strictEqual((await change(member, { permissions: [] })).statusCode, 400, "an empty list would lock them out");
  assert.strictEqual((await change(member, { permissions: ["loans.read"] })).statusCode, 400, "nothing known in it");
  await change(member, { permissions: ["payments.create", "team.create"] });
  let access = Admin.accessFor(await member);
  assert.deepStrictEqual(Object.keys(access).filter((k) => access[k]).sort(), ["finance", "invoices.read", "payments.create"]);
  assert.strictEqual(Admin.can(await signedIn(), "enquiries.read"), false);
  await change(member, { permissions: null });
  assert.strictEqual(Admin.can(await signedIn(), "enquiries.read"), true, "back to the role's");

  // Another role: where they sign in follows it, and the list of their own is gone
  await change(member, { permissions: ["traffic.read"] });
  await change(member, { roleId: writer });
  access = Admin.accessFor(member);
  assert.deepStrictEqual([member.role, access.crm, access["blogs.read"]], ["admin", false, true]);
  assert.strictEqual((await change(new Admin({ username: "boss", email: Admin.SUPER_EMAIL, role: "super" }), { roleId: desk })).statusCode, 400, "the super admin is pinned");

  console.log("crm access: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

// Run: node controllers/crmAccess.check.js  (no database needed)
// CRM access: the super admin always; everyone else as the super admin sets it
// (never set: admins on, team members off). Covers the crm.buzingbee.com sign-in portal, the /api/leads
// guard, the session cache, and the super admin's per-user toggle.
const assert = require("assert");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const { getJwtSecret } = require("../config");
const { finishLogin, updateAdminRole } = require("./adminController");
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
  Admin.findById = () => ({ select: async () => member });
  const token = jwt.sign({ id: member._id }, getJwtSecret());
  const signedIn = async () => {
    const r = { headers: { authorization: `Bearer ${token}` } };
    await protectAdmin(r, fakeRes(), () => {});
    return r.admin;
  };
  assert.strictEqual((await signedIn()).canCrm, false);

  // Super admin turns it on; the cached session picks it up straight away
  Admin.findById = async () => member;
  let res = fakeRes();
  await updateAdminRole({ params: { id: String(member._id) }, body: { showCrm: "yes" } }, res);
  assert.strictEqual(res.statusCode, 400, "must be a boolean");
  res = fakeRes();
  await updateAdminRole({ params: { id: String(member._id) }, body: { showCrm: true } }, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.admin.showCrm, true);
  Admin.findById = () => ({ select: async () => member });
  assert.strictEqual((await signedIn()).canCrm, true);
  forgetAdmin(member._id);

  // ...and off again for an admin
  const boss = user("admin");
  for (const on of [false, true]) {
    Admin.findById = async () => boss;
    res = fakeRes();
    await updateAdminRole({ params: { id: String(boss._id) }, body: { showCrm: on } }, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.admin.access.crm, on);
    assert.strictEqual(Admin.canUseCrm(boss), on);
  }

  console.log("crm access: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

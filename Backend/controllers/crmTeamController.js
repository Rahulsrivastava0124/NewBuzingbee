// The CRM: a company's own office people and roles, and its plan. Everything here is
// about the signed-in user's company only (utils/tenant.js).
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const TelecallerDocument = require("../models/TelecallerDocument");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const Role = require("../models/Role");
const { forgetAdmin, forgetEveryone } = require("../middleware/authMiddleware");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");
const { EMAIL_RE } = require("../utils/validate");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");
const { clean, menuFor } = require("../utils/permissions");
const { dayRange } = require("../utils/days");

const text = (v) => String(v ?? "").trim();

// Nobody can hand out, or change someone who has, more than they have themselves
const covers = (req, permissions) => permissions.every((p) => Admin.can(req.admin, p));
const TOO_MUCH = "You can't give or change more access than you have yourself";

const roleView = (r, people = []) => ({
  id: String(r._id),
  name: r.name,
  permissions: Role.permissionsOf(r),
  people: people.filter((p) => String(p.crmRole?._id || p.crmRole) === String(r._id)).length,
});
const personView = (p, req, work) => ({
  id: String(p._id),
  name: p.username,
  email: p.email,
  phone: p.phone,
  isOwner: p.isOwner,
  me: String(p._id) === req.admin.id,
  role: p.isOwner ? "Owner" : p.crmRole?.name || (p.role === "team" ? "Team" : "Admin"),
  roleId: p.crmRole ? String(p.crmRole._id) : null,
  canEdit: mayTouch(req, p),
  ...(work && { leads: { open: 0, late: 0, ...work[String(p._id)] } }),
});
// Never yourself or the owner from here, and nobody who has more than you
const mayTouch = (req, p) =>
  Boolean(p.crmRole) && !p.isOwner && String(p._id) !== req.admin.id && covers(req, Role.permissionsOf(p.crmRole));

const officePeople = async () =>
  (await Admin.find({ "telecaller.enabled": { $ne: true } })
    .select(`username email phone createdAt ${Admin.CRM_FIELDS}`)
    .populate("crmRole", "name portal permissions access")
    .sort({ createdAt: 1 })
    .lean()).filter((p) => Admin.canUseCrm(p));

// { their id: { open, late } }: open leads, and those whose follow-up was due before today.
// Only for someone who sees everyone's leads; null for others
const workOf = async (req) => {
  if (!Admin.can(req.admin, "everyone.read")) return null;
  const late = { $and: [{ $gt: ["$nextFollowUpAt", null] }, { $lt: ["$nextFollowUpAt", dayRange(7).today] }] };
  const rows = await Lead.aggregate([
    { $match: { dealStatus: "open", temperature: { $ne: "not-qualified" }, doNotContact: { $ne: true } } }, // "All open" on the Leads page
    { $project: { nextFollowUpAt: 1, who: { $setUnion: [["$owner"], [{ $ifNull: ["$partner", "$owner"] }]] } } }, // both of a lead's two people
    { $unwind: "$who" },
    { $group: { _id: "$who", open: { $sum: 1 }, late: { $sum: { $cond: [late, 1, 0] } } } },
  ]);
  return Object.fromEntries(rows.map(({ _id, ...n }) => [String(_id), n]));
};

// GET /crm/team
const getTeam = async (req, res) => {
  try {
    const [people, roles, company, telecallers, work] = await Promise.all([
      officePeople(),
      Role.find().sort({ createdAt: 1 }).lean(),
      Company.findById(req.admin.companyId).lean(),
      Admin.countDocuments({ "telecaller.enabled": true }),
      workOf(req),
    ]);
    return ok(res, {
      menu: menuFor("client"),
      people: people.map((p) => personView(p, req, work)),
      roles: roles.map((r) => ({ ...roleView(r, people), canEdit: covers(req, Role.permissionsOf(r)) && r.name !== req.admin.roleName })),
      office: { used: people.length, max: company?.officeLogins ?? null },
      telecallers: { used: telecallers, max: company?.telecallers ?? null },
    });
  } catch (error) {
    return fail(res, "Failed to load your team", error);
  }
};

// Reads the form onto `user`; the error as { field: message } or null
const applyPerson = async (req, user, b) => {
  const name = text(b.name);
  const email = text(b.email).toLowerCase();
  const phone = text(b.phone);
  if (!Admin.validName(name)) return { name: "Enter their name (letters, numbers, spaces)" };
  if (!EMAIL_RE.test(email)) return { email: "Enter a valid email address" };
  if (email === Admin.SUPER_EMAIL) return { email: "This email already has an account" };
  if (!normalizeIndianMobile(phone)) return { phone: "Enter a 10-digit mobile number" };
  const role = mongoose.isValidObjectId(b.roleId) ? await Role.findById(b.roleId).lean() : null;
  if (!role) return { roleId: "Choose a role" };
  if (!covers(req, Role.permissionsOf(role))) return { roleId: TOO_MUCH };
  const taken = await Admin.taken({ id: user._id, username: name, email });
  if (taken) return taken.startsWith("This email") ? { email: taken } : { name: taken };
  Object.assign(user, { username: name, email, phone, crmRole: role._id, role: role.portal });
  return null;
};
const badFields = (res, fields) => bad(res, Object.values(fields)[0], fields);

// POST /crm/team { name, email, phone, roleId }
const addPerson = async (req, res) => {
  try {
    const company = await Company.findById(req.admin.companyId).lean();
    if (company?.officeLogins != null && (await officePeople()).length >= company.officeLogins) {
      return bad(res, `Your plan has ${company.officeLogins} office logins and all are in use.`);
    }
    const user = new Admin({ showBills: false });
    const wrong = await applyPerson(req, user, req.body || {});
    if (wrong) return badFields(res, wrong);
    await user.save();
    return created(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Someone with this name or email already exists");
    return fail(res, "Failed to add the person", error);
  }
};

const loadPerson = async (req, res) => {
  const user = mongoose.isValidObjectId(req.params.id) ? await Admin.findById(req.params.id).populate("crmRole", "permissions access") : null;
  if (!user || user.telecaller?.enabled) {
    notFound(res, "Person");
    return null;
  }
  if (!mayTouch(req, user)) {
    forbidden(res, "You can't change this person here");
    return null;
  }
  return user;
};

// PUT /crm/team/:id
const editPerson = async (req, res) => {
  try {
    const user = await loadPerson(req, res);
    if (!user) return undefined;
    const wrong = await applyPerson(req, user, req.body || {});
    if (wrong) return badFields(res, wrong);
    await user.save();
    forgetAdmin(user._id);
    return ok(res, { id: String(user._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "Someone with this name or email already exists");
    return fail(res, "Failed to save", error);
  }
};

// DELETE /crm/team/:id — signed out at once; their leads go to the second person on them, else to whoever removes them
const removePerson = async (req, res) => {
  try {
    const user = await loadPerson(req, res);
    if (!user) return undefined;
    await Lead.updateMany({ partner: user._id }, { $set: { partner: null } });
    await Lead.updateMany({ owner: user._id, partner: { $ne: null } }, [{ $set: { owner: "$partner", partner: null } }], { updatePipeline: true });
    const { modifiedCount } = await Lead.updateMany({ owner: user._id }, { $set: { owner: req.admin.id } });
    await Admin.deleteOne({ _id: user._id });
    await TelecallerDocument.deleteMany({ admin: user._id }); // from when they were a telecaller
    forgetAdmin(user._id);
    return ok(res, { movedLeads: modifiedCount });
  } catch (error) {
    return fail(res, "Failed to remove the person", error);
  }
};

const readRole = (req) => {
  const b = req.body || {};
  return { name: text(b.name).slice(0, 40), permissions: clean(b.permissions, "client") };
};

// POST /crm/roles, PUT /crm/roles/:id { name, permissions: ["leads.read", ...] }
const saveRole = async (req, res) => {
  try {
    const next = readRole(req);
    if (!next.name) return bad(res, "Name the role", { name: "Name the role" });
    if (!next.permissions?.length) return bad(res, "Tick at least one permission");
    if (!covers(req, next.permissions)) return forbidden(res, TOO_MUCH);
    let role = new Role();
    if (req.params.id) {
      role = mongoose.isValidObjectId(req.params.id) ? await Role.findById(req.params.id) : null;
      if (!role) return notFound(res, "Role");
      if (!covers(req, Role.permissionsOf(role))) return forbidden(res, TOO_MUCH);
      if (role.name === req.admin.roleName) return forbidden(res, "You can't change your own role");
    }
    role.set(next);
    // "sales" is "Sales" too
    if (await Role.exists({ name: next.name, _id: { $ne: role._id } }).collation({ locale: "en", strength: 2 })) {
      return bad(res, "A role with this name already exists", { name: "Already used" });
    }
    await role.save();
    forgetEveryone();
    return (req.params.id ? ok : created)(res, { id: String(role._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "A role with this name already exists", { name: "Already used" });
    return fail(res, "Failed to save the role", error);
  }
};

// DELETE /crm/roles/:id — only once nobody has it
const removeRole = async (req, res) => {
  try {
    const role = mongoose.isValidObjectId(req.params.id) ? await Role.findById(req.params.id).lean() : null;
    if (!role) return notFound(res, "Role");
    if (!covers(req, Role.permissionsOf(role))) return forbidden(res, TOO_MUCH);
    const people = await Admin.countDocuments({ crmRole: role._id });
    if (people) return bad(res, `${people} ${people === 1 ? "person has" : "people have"} this role. Give them another one first.`);
    await Role.deleteOne({ _id: role._id });
    return ok(res, { id: req.params.id });
  } catch (error) {
    return fail(res, "Failed to delete the role", error);
  }
};

module.exports = { getTeam, addPerson, editPerson, removePerson, saveRole, removeRole, officePeople };

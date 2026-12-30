// Roles of BuzingBee's own panel, and who has which. Super admin only (adminRoutes).
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const OfficeRole = require("../models/OfficeRole");
const { forgetEveryone } = require("../middleware/authMiddleware");
const { ok, created, bad, notFound, fail } = require("../utils/respond");
const { OFFICE, clean, menuFor } = require("../utils/permissions");

const findRole = async (id) => (mongoose.isValidObjectId(id) ? OfficeRole.findById(id) : null);

// GET /admin/roles — the roles, and the rows of the role screen
const listRoles = async (_req, res) => {
  try {
    // The first visit: a set to start from. Nobody is given one until the super admin does it.
    if (!(await OfficeRole.exists({}))) {
      for (const role of OfficeRole.STARTERS) {
        await new OfficeRole(role).save().catch((e) => {
          if (e.code !== 11000) throw e; // two first visits at once
        });
      }
    }
    const [roles, people] = await Promise.all([
      OfficeRole.find().sort({ createdAt: 1, _id: 1 }).lean(),
      Admin.find({ officeRole: { $ne: null } }).select("officeRole").lean(),
    ]);
    return ok(res, {
      menu: menuFor("office"),
      roles: roles.map((r) => ({
        id: String(r._id),
        name: r.name,
        portal: r.portal,
        permissions: r.permissions.filter((key) => OFFICE.includes(key)), // some were saved while the panel had leads
        people: people.filter((p) => String(p.officeRole) === String(r._id)).length,
      })),
    });
  } catch (error) {
    return fail(res, "Failed to load the roles", error);
  }
};

// POST /admin/roles, PUT /admin/roles/:id { name, portal, permissions }
const saveRole = async (req, res) => {
  try {
    const b = req.body || {};
    const name = String(b.name ?? "").trim().slice(0, 40);
    const permissions = clean(b.permissions, "office");
    if (!name) return bad(res, "Name the role", { name: "Name the role" });
    if (!permissions?.length) return bad(res, "Tick at least one permission");
    const role = req.params.id ? await findRole(req.params.id) : new OfficeRole();
    if (!role) return notFound(res, "Role");
    role.set({ name, permissions, portal: b.portal === "admin" ? "admin" : "team" });
    // "sales" is "Sales" too
    if (await OfficeRole.exists({ name, _id: { $ne: role._id } }).collation({ locale: "en", strength: 2 })) {
      return bad(res, "A role with this name already exists", { name: "Already used" });
    }
    await role.save();
    // its people follow at once (someone with a list of their own keeps it)
    if (req.params.id) await Admin.updateMany({ officeRole: role._id }, { $set: { permissions, role: role.portal } });
    forgetEveryone();
    return (req.params.id ? ok : created)(res, { id: String(role._id) });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "A role with this name already exists", { name: "Already used" });
    return fail(res, "Failed to save the role", error);
  }
};

// DELETE /admin/roles/:id — only once nobody has it
const removeRole = async (req, res) => {
  try {
    const role = await findRole(req.params.id);
    if (!role) return notFound(res, "Role");
    const people = await Admin.countDocuments({ officeRole: role._id });
    if (people) return bad(res, `${people} ${people === 1 ? "person has" : "people have"} this role. Give them another one first.`);
    await role.deleteOne();
    return ok(res, { id: req.params.id });
  } catch (error) {
    return fail(res, "Failed to delete the role", error);
  }
};

module.exports = { findRole, listRoles, saveRole, removeRole };

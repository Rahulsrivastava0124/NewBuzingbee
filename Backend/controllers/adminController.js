const Admin = require("../models/Admin");
const TelecallerDocument = require("../models/TelecallerDocument");
const Company = require("../models/Company");
const { findRole } = require("./officeRoleController");
const { clean } = require("../utils/permissions");
const { SUPER_EMAIL, SERVICES, accessFor } = Admin;

// A user as the panel lists it: the stored fields plus what they may actually use
const withAccess = (doc) => ({ ...doc.toObject(), access: accessFor(doc) });

// Optional phone: digits with an optional leading +, spaces/dashes allowed (7-15 digits)
const cleanPhone = (value) => String(value ?? "").trim();
const isValidPhone = (phone) => {
  if (phone === "") return true;
  const digits = phone.replace(/\D/g, "").length;
  return /^\+?[\d\s-]+$/.test(phone) && digits >= 7 && digits <= 15;
};
// null when the list has an unknown service
const cleanServices = (value) => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((s) => !SERVICES.includes(s))) return null;
  return [...new Set(value)];
};
const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config");
const { logAuthEvent } = require("../middleware/auditLog");
const { forgetAdmin } = require("../middleware/authMiddleware");
const { PAYMENT_FIELDS, UPI_RE } = require("../utils/payment");
const { isHomeId } = require("../utils/tenant");
const { ok, bad, notFound, fail } = require("../utils/respond");

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "10d";

const generateToken = (admin) => {
  const token = jwt.sign(
    {
      id: admin._id,
      username: admin.username,
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN },
  );

  const decoded = jwt.decode(token);
  const expiresAt = decoded?.exp ? Number(decoded.exp) * 1000 : null;

  return { token, expiresAt };
};

const adminRegister = async (req, res) => {
  try {
    const { username, email } = req.body;
    const phone = cleanPhone(req.body.phone);
    const services = cleanServices(req.body.services);
    if (!isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    }
    if (!services) {
      return res.status(400).json({ success: false, message: "Unknown service selected" });
    }

    // Only a super admin may create new users — except during bootstrap when
    // no super exists yet (first install, or pre-role deployment), in which
    // case any authenticated admin may register team@buzingbee.com and get
    // the system going
    if (req.admin?.role !== "super") {
      const superExists = await Admin.exists({ role: "super" });
      if (superExists) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }
    }

    if (!username || !email) {
      return res.status(400).json({
        success: false,
        message: "Username and email are required",
      });
    }

    if (!Admin.validName(String(username).trim())) {
      return res.status(400).json({
        success: false,
        message: "Name needs letters; numbers, spaces, dots and hyphens are fine too (2 to 60 characters)",
      });
    }

    const taken = await Admin.taken({ username: String(username).trim(), email: String(email).trim().toLowerCase() });
    if (taken) return res.status(409).json({ success: false, message: taken });

    // The super admin's own account is the only one without a role from Roles & permissions
    // (its "super" is set by the model's pre-save hook)
    const role = await findRole(req.body.roleId);
    if (!role && String(email).trim().toLowerCase() !== SUPER_EMAIL) {
      return res.status(400).json({ success: false, message: "Choose a role" });
    }

    const admin = await Admin.create({
      username,
      email,
      ...(role ? { officeRole: role._id, role: role.portal, permissions: role.permissions } : {}),
      phone,
      services,
    });

    return res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      data: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const APP_ONLY = "Telecallers sign in from the BuzingBee app only, not on the web.";

// Why someone can't sign in at the CRM, or a CRM person at BuzingBee's panel: where they do
const signsInElsewhere = (admin) => {
  const portal = ["crm", ...Admin.ROLES].find((p) => Admin.canSignInAt(admin, p));
  return {
    success: false,
    portal,
    message: portal ? `This account signs in at ${portalUrl(portal)}` : "This account has no sign-in. Ask your admin for access.",
  };
};

// Last step of every sign-in (WhatsApp or email code): keeps the super role
// pinned, enforces the role's portal, logs the event and issues the token
const finishLogin = async (req, res, admin) => {
  // Bootstrap: ensure the designated super admin keeps that role even on an
  // existing account that pre-dates the role column
  if (admin.email === SUPER_EMAIL && admin.role !== "super") {
    admin.role = "super";
    await admin.save();
  }

  // Each role signs in on its own subdomain (super./admin./team.). The panel
  // sends which one; an account may only sign in on its own role's portal.
  const { portal } = req.body;
  const company = isHomeId(admin.company) ? null : await Company.findById(admin.company).lean();
  if (company?.paused || (!company && Admin.isCrmOnly(admin))) {
    logAuthEvent(req, { action: "login_failed", username: admin.username, admin: admin._id, company: admin.company, success: false });
    return res
      .status(403)
      .json({ success: false, message: "Your company's account is paused. Please contact BuzingBee." });
  }
  if (portal) {
    if (![...Admin.ROLES, "app", "crm"].includes(portal)) {
      return res.status(400).json({ success: false, message: "Unknown sign-in portal" });
    }
    const role = admin.role || "admin";
    // A CRM person at BuzingBee's own panel, or BuzingBee's at the CRM
    if ((portal === "crm" || (Admin.isCrmOnly(admin) && portal !== "app")) && !Admin.isAppOnly(admin) && !Admin.canSignInAt(admin, portal)) {
      logAuthEvent(req, { action: "login_failed", username: admin.username, admin: admin._id, company: admin.company, success: false });
      return res.status(403).json(signsInElsewhere(admin));
    }
    if (portal !== "app" && Admin.isAppOnly(admin)) {
      logAuthEvent(req, { action: "login_failed", username: admin.username, admin: admin._id, success: false });
      return res.status(403).json({ success: false, message: APP_ONLY });
    }
    // The BuzingBee field app: telecallers only
    if (portal === "app" && !Admin.canSignInAt(admin, portal)) {
      logAuthEvent(req, { action: "login_failed", username: admin.username, admin: admin._id, success: false });
      return res.status(403).json({
        success: false,
        message: "Only telecallers can sign in to the BuzingBee app. Ask your admin to add you as a telecaller.",
      });
    }
    if (portal !== "app" && !Admin.canSignInAt(admin, portal)) {
      logAuthEvent(req, {
        action: "login_failed",
        username: admin.username,
        admin: admin._id,
        success: false,
      });
      return res.status(403).json({
        success: false,
        message: `This account can't sign in here. Use the ${role} portal: ${portalUrl(role)}`,
      });
    }
  }

  logAuthEvent(req, {
    action: "login",
    username: admin.username,
    admin: admin._id,
    company: admin.company,
    success: true,
  });

  const { token, expiresAt } = generateToken(admin);

  return res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    expiresAt,
    data: {
      id: admin._id,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    },
  });
};

const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id)
      .select(`username email phone services payment leadView createdAt updatedAt ${Admin.CRM_FIELDS}`)
      .populate(Admin.ROLE_FIELDS);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      // the panel signs an app-only account out
      admin: {
        ...withAccess(admin),
        appOnly: Admin.isAppOnly(admin),
        crmOnly: req.admin.crmOnly,
        isOwner: req.admin.isOwner,
        roleName: req.admin.roleName,
        company: { name: req.admin.companyName, logoUrl: req.admin.companyLogo, state: req.admin.companyState, endsAt: req.admin.companyEndsAt, demo: req.admin.companyDemo },
      },
    });
  } catch (_error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const updateAdminProfile = async (req, res) => {
  try {
    const { username, email } = req.body;
    const admin = await Admin.findById(req.admin.id);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    const trimmedUsername = typeof username === "string" ? username.trim() : "";
    const trimmedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    let profileChanged = false;

    if (trimmedUsername && !Admin.validName(trimmedUsername)) {
      return res.status(400).json({
        success: false,
        message: "Name needs letters; numbers, spaces, dots and hyphens are fine too (2 to 60 characters)",
      });
    }
    if (trimmedEmail && trimmedEmail !== admin.email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return res.status(400).json({ success: false, message: "Enter a valid email address" });
      }
      // The super role follows this address, so it can neither leave the
      // super admin nor be claimed by anyone else (same rule as editAdmin)
      if (admin.email === SUPER_EMAIL) {
        return res.status(400).json({ success: false, message: "The super admin's email is pinned" });
      }
      if (trimmedEmail === SUPER_EMAIL) {
        return res.status(400).json({ success: false, message: "That email is reserved" });
      }
    }

    if (trimmedUsername && trimmedUsername !== admin.username) {
      admin.username = trimmedUsername;
      profileChanged = true;
    }

    if (trimmedEmail && trimmedEmail !== admin.email) {
      admin.email = trimmedEmail;
      profileChanged = true;
    }

    if (profileChanged) {
      const taken = await Admin.taken({ id: admin._id, username: admin.username, email: admin.email });
      if (taken) return res.status(409).json({ success: false, message: taken });
    }

    if (!profileChanged) {
      return res.status(400).json({
        success: false,
        message: "No changes submitted",
      });
    }

    await admin.save();
    forgetAdmin(admin._id);
    // A new email ends every session (models/Admin.js): this one carries on with a fresh token

    const message = "Profile updated";

    return res.status(200).json({
      success: true,
      message,
      ...generateToken(admin),
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
      },
    });
  } catch (_error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Bank/UPI details for the signed-in admin's personal-client invoices
const updatePaymentDetails = async (req, res) => {
  try {
    const body = req.body || {};
    if (body.upiId && !UPI_RE.test(String(body.upiId).trim())) {
      return res.status(400).json({ success: false, message: "UPI ID must look like name@bank" });
    }
    const admin = await Admin.findById(req.admin.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }
    PAYMENT_FIELDS.forEach((field) => {
      if (body[field] !== undefined) admin.payment[field] = String(body[field]);
    });
    await admin.save();
    return res.json({ success: true, payment: admin.payment });
  } catch (_error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Team members (used by the "managed by" dropdown AND the user-management page)
const listAdmins = async (req, res) => {
  try {
    // Only the super admin (who pays expense wallets) also gets each person's UPI
    // ID and account name, to show a pay-by-UPI QR code
    // telecaller.enabled only: the Users page leaves telecallers out (salary and phone stay private)
    const fields = `username email phone services createdAt ${Admin.CRM_FIELDS}`;
    const admins = await Admin.find(
      {},
      req.admin?.role === "super" ? `${fields} payment.upiId payment.bankAccountName` : fields,
    ).populate(Admin.ROLE_FIELDS).sort({
      role: 1,
      username: 1,
    });
    // Everyone picks people by name; their email and phone are for those who manage them
    const seesContacts = ["users.read", "team.read", "telecallers.read"].some((p) => Admin.can(req.admin, p));
    const people = admins.map(withAccess);
    return res.json({
      success: true,
      admins: seesContacts ? people : people.map((p) => (String(p._id) === String(req.admin?.id) ? p : { ...p, email: undefined, phone: undefined })),
    });
  } catch (_error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /admin/users/:id — what a user may do: { roleId } gives them a role, { permissions }
// a list of their own instead (null: back to the role's). Super admin only.
const setUserAccess = async (req, res) => {
  try {
    const { roleId, permissions } = req.body || {};
    const own = permissions && clean(permissions, "office");
    if (roleId === undefined && permissions === undefined) return bad(res, "No changes submitted");
    if (permissions !== undefined && permissions !== null && !own?.length) return bad(res, "Tick at least one permission");

    const admin = await Admin.findById(req.params.id);
    if (!admin) return notFound(res, "User");
    if (admin.email === SUPER_EMAIL) return bad(res, "The super admin's access is pinned");
    if (admin.crmRole || admin.isOwner) return bad(res, "Their role is set in the CRM, on the Team page");

    if (roleId !== undefined) {
      const role = await findRole(roleId);
      if (!role) return bad(res, "Choose a role");
      admin.set({ officeRole: role._id, role: role.portal, permissions: role.permissions, ownPermissions: undefined });
    }
    if (permissions !== undefined) admin.ownPermissions = own || undefined;
    await admin.save();
    forgetAdmin(admin._id);
    return ok(res, { admin: { id: String(admin._id), role: admin.role, access: accessFor(admin) } });
  } catch (error) {
    return fail(res, "Failed to change their access", error);
  }
};

// Edit a user's username / email / phone. Super admin: anyone (the super
// admin's own email stays pinned). Others with the Users feature: team members only.
const editAdmin = async (req, res) => {
  try {
    const { username, email, phone, services } = req.body || {};
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (req.admin.role !== "super" && admin.role !== "team") {
      return res
        .status(403)
        .json({ success: false, message: "Admins can only edit team members" });
    }

    const nextUsername = username === undefined ? admin.username : String(username).trim();
    const nextEmail = email === undefined ? admin.email : String(email).trim().toLowerCase();

    if (!Admin.validName(nextUsername)) {
      return res.status(400).json({
        success: false,
        message: "Name needs letters; numbers, spaces, dots and hyphens are fine too (2 to 60 characters)",
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return res.status(400).json({ success: false, message: "Enter a valid email address" });
    }
    if (admin.email === SUPER_EMAIL && nextEmail !== SUPER_EMAIL) {
      return res
        .status(400)
        .json({ success: false, message: "The super admin's email is pinned" });
    }
    if (nextEmail === SUPER_EMAIL && admin.email !== SUPER_EMAIL) {
      return res.status(400).json({ success: false, message: "That email is reserved" });
    }
    const nextPhone = phone === undefined ? admin.phone : cleanPhone(phone);
    if (!isValidPhone(nextPhone)) {
      return res.status(400).json({ success: false, message: "Enter a valid phone number" });
    }
    const nextServices = services === undefined ? admin.services : cleanServices(services);
    if (!nextServices) {
      return res.status(400).json({ success: false, message: "Unknown service selected" });
    }

    // The sign-in code goes to the email or phone, so whoever sets them owns the account:
    // not for someone who may do more than you
    if (req.admin.role !== "super" && (nextEmail !== admin.email || nextPhone !== admin.phone)) {
      await admin.populate(Admin.ROLE_FIELDS);
      if (Object.entries(Admin.accessFor(admin)).some(([p, has]) => has && !Admin.can(req.admin, p))) {
        return res.status(403).json({ success: false, message: "Their access is more than yours: ask the super admin to change their email or phone" });
      }
    }

    const taken = await Admin.taken({ id: admin._id, username: nextUsername, email: nextEmail });
    if (taken) return res.status(409).json({ success: false, message: taken });

    admin.username = nextUsername;
    admin.email = nextEmail;
    admin.phone = nextPhone;
    admin.services = nextServices;
    await admin.save();
    forgetAdmin(admin._id);
    return res.json({
      success: true,
      message: "User updated",
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        phone: admin.phone,
        services: admin.services,
        role: admin.role,
      },
    });
  } catch (_error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (admin.email === SUPER_EMAIL) {
      return res
        .status(400)
        .json({ success: false, message: "The super admin cannot be deleted" });
    }
    if (String(admin._id) === String(req.admin.id)) {
      return res
        .status(400)
        .json({ success: false, message: "You cannot delete yourself" });
    }

    await admin.deleteOne();
    await TelecallerDocument.deleteMany({ admin: admin._id }); // their Aadhaar card and other papers
    forgetAdmin(admin._id);
    return res.json({ success: true, message: "User removed" });
  } catch (_error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Panel URL for a role: ADMIN_PANEL_URL with its "admin." label swapped for
// the role, e.g. https://admin.buzingbee.com -> https://team.buzingbee.com.
// Emails always link to the live domain unless ADMIN_PANEL_URL overrides it
// (set it to http://localhost:5173 to get local links while developing).
const DEFAULT_PANEL_URL = "https://admin.buzingbee.com";
const portalUrl = (role) => {
  const base = (process.env.ADMIN_PANEL_URL || DEFAULT_PANEL_URL).replace(/\/+$/, "");
  try {
    const url = new URL(base);
    if (url.hostname.startsWith("admin.")) url.hostname = `${role}.${url.hostname.slice(6)}`;
    return url.origin;
  } catch {
    return base;
  }
};

module.exports = {
  adminRegister,
  getAdminProfile,
  updateAdminProfile,
  updatePaymentDetails,
  listAdmins,
  setUserAccess,
  editAdmin,
  deleteAdmin,
  finishLogin,
  portalUrl,
  APP_ONLY,
  signsInElsewhere,
};

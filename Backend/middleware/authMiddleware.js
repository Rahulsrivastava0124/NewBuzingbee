const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const { HOME_ID, isHomeId, inCompany, inEither } = require("../utils/tenant");
require("../models/Role"); // for populate
const { getJwtSecret } = require("../config");

// A token proves a past login, not that the account still exists or still has
// the same role. Load the admin from the database, caching the answer briefly
// so each request does not hit MongoDB. Call forgetAdmin(id) after deleting an
// admin or changing their role/bill access so it takes effect immediately.
const CACHE_TTL_MS = 60 * 1000;
const adminCache = new Map();

const loadAdmin = async (id) => {
  const cached = adminCache.get(id);
  if (cached && cached.until > Date.now()) return cached.admin;

  // The token says who; which company they are in comes from their own record, never the request
  const doc = await inEither(() =>
    Admin.findById(id).select(`username email passwordChangedAt ${Admin.CRM_FIELDS}`).populate(Admin.ROLE_FIELDS),
  );
  let admin = null;
  if (doc) {
    // Accounts that pre-date the role column (or are already signed in) get
    // the pinned super role here, not only at login
    if (doc.email === Admin.SUPER_EMAIL && doc.role !== "super") {
      await inCompany(HOME_ID, () => Admin.updateOne({ _id: doc._id }, { role: "super" }));
      doc.role = "super";
    }
    const access = Admin.accessFor(doc);
    const home = isHomeId(doc.company); // BuzingBee's own people: no client, no plan
    const company = home ? null : await Company.findById(doc.company).lean();
    admin = {
      id: String(doc._id),
      username: doc.username,
      role: doc.role,
      access,
      showBills: access.finance,
      canCrm: access.crm,
      companyId: String(doc.company || HOME_ID),
      companyName: company?.name || "BuzingBee",
      companyLogo: company?.logoUrl || "",
      companyDemo: company?.demo === true,
      // A client's company that is gone has no CRM
      companyEndsAt: company?.endsAt || null,
      companyState: home ? "active" : company ? Company.stateOf(company) : "paused",
      crmOnly: Admin.isCrmOnly(doc),
      isOwner: doc.isOwner,
      roleName: doc.crmRole?.name || doc.officeRole?.name || "",
      passwordChangedAt: doc.passwordChangedAt ? doc.passwordChangedAt.getTime() : 0,
    };
  }
  adminCache.set(id, { admin, until: Date.now() + CACHE_TTL_MS });
  if (adminCache.size > 500) adminCache.clear();
  return admin;
};

// The admin a verified token belongs to, or null if the account is gone or the
// token was issued before the password last changed
const adminForToken = async (decoded) => {
  const admin = decoded?.id ? await loadAdmin(String(decoded.id)) : null;
  if (!admin || (decoded.iat || 0) * 1000 < admin.passwordChangedAt) return null;
  return admin;
};

const readToken = (req) => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.split(" ")[1] : "";
};

const unauthorized = (res, message = "Unauthorized") =>
  res.status(401).json({ success: false, message });

// All a client's CRM user may call. A list of what is allowed, so a new BuzingBee page
// (finance, website, settings) is closed to them without anyone thinking of it.
const CRM_PATHS = /^\/api\/(leads|mobile|crm)(\/|$)/;
const crmUserMayCall = (req, path) =>
  CRM_PATHS.test(path) ||
  (path === "/api/admin/profile" && ["GET", "PUT"].includes(req.method)) ||
  (path === "/api/admin/users" && req.method === "GET");

// Sent by the CRM app (CRM/): it says so itself, and the browser says the address
const fromCrmApp = ({ headers }) =>
  headers["x-app"] === "crm" || /^https?:\/\/((admin|team)\.)?crm\./i.test(headers.origin || headers.referer || "");

// Why this company's user is refused, as [status, message], or null
const companyBlock = (req) => {
  const { admin } = req;
  const path = `${req.baseUrl || ""}${req.path || ""}`;
  if (admin.crmOnly && !crmUserMayCall(req, path)) return [403, "You don't have access to this"];
  if (!CRM_PATHS.test(path)) return null;
  if (admin.companyState === "paused") return [403, "Your company's account is paused. Please contact BuzingBee."];
  // Plan over: everything can be seen, nothing changed. Phones may still report in (a
  // refusal there would sign the telecaller's phone out), a notification can be seen, and help asked for.
  if (admin.companyState === "ended" && req.method !== "GET" && !path.startsWith("/api/mobile/devices/") && !/^\/api\/crm\/(notices\/|support$)/.test(path)) {
    return [402, "Your CRM plan has ended. You can see everything; renew to make changes."];
  }
  return null;
};

const protectAdmin = async (req, res, next) => {
  const token = readToken(req);
  if (!token) return unauthorized(res);

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    const admin = await adminForToken(decoded);
    if (!admin) return unauthorized(res, "Invalid or expired token");

    // Clients only, on every request: a login of BuzingBee's back office is no use in the CRM,
    // even one from before. 401 signs that page out
    if (!admin.crmOnly && fromCrmApp(req)) {
      return res.status(401).json({ success: false, office: true, message: "This login is for BuzingBee's admin panel, not the CRM" });
    }

    req.admin = admin;
    const blocked = companyBlock(req);
    if (blocked) return res.status(blocked[0]).json({ success: false, message: blocked[1] });
    return inCompany(admin.companyId, next);
  } catch (_error) {
    return unauthorized(res, "Invalid or expired token");
  }
};

// For public endpoints that show more to a signed-in admin (e.g. drafts).
// An invalid or missing token simply means "anonymous".
const optionalAdmin = async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });
    const admin = await adminForToken(decoded);
    // these pages are BuzingBee's website: to a client's people they are the public site
    if (admin && !admin.crmOnly) {
      req.admin = admin;
      return inCompany(admin.companyId, next);
    }
  } catch (_error) {
    // anonymous
  }
  return next();
};

// Call after deleting an admin or changing their role/bill access.
const forgetAdmin = (id) => adminCache.delete(String(id));
// Call after changing a company or a role: it concerns everyone in it
const forgetEveryone = () => adminCache.clear();

const requireRole = (...roles) => (req, res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }
  return next();
};

// What their role lets them do (utils/permissions.js): any one of these is enough
const requireAccess = (...permissions) => (req, res, next) => {
  if (!permissions.some((p) => Admin.can(req.admin, p))) {
    return res.status(403).json({ success: false, message: "Your role doesn't allow this" });
  }
  return next();
};

// After optionalAdmin: someone whose role doesn't cover these pages sees what the public sees
const publicUnless = (permission) => (req, _res, next) => {
  if (req.admin && !Admin.can(req.admin, permission)) req.admin = undefined;
  next();
};

const requireBills = (req, res, next) => {
  if (!req.admin?.showBills) {
    return res.status(403).json({ success: false, message: "You don't have access to bills" });
  }
  return next();
};

const requireCrm = (req, res, next) => {
  if (!req.admin?.canCrm) {
    return res.status(403).json({ success: false, message: "You don't have access to the CRM" });
  }
  return next();
};

module.exports = {
  protectAdmin,
  optionalAdmin,
  forgetAdmin,
  forgetEveryone,
  requireRole,
  requireSuper: requireRole("super"),
  requireAccess,
  publicUnless,
  requireBills,
  requireCrm,
};

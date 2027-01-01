const mongoose = require("mongoose");
const { companyScoped, inEither, isHomeId, sharedModel } = require("../utils/tenant");
const Role = require("./Role");
require("./OfficeRole"); // for populate
const { OFFICE, CLIENT, TELECALLER, isFinance, fromSwitches } = require("../utils/permissions");

const ROLES = ["super", "admin", "team"];
// The older on/off switches. They still say what someone may do until the super admin gives
// them a role on Roles & permissions; null means their admin/team default.
const FEATURES = [
  "content", "enquiries", "analytics", "users", "hr", "devices", "allLeads", "crmSettings", "companyClients", "personalClients",
];
const ADMIN_DEFAULTS = Object.fromEntries(FEATURES.map((f) => [f, true]));
const ROLE_DEFAULTS = {
  admin: ADMIN_DEFAULTS,
  team: {
    ...ADMIN_DEFAULTS,
    content: false,
    users: false,
    hr: false,
    devices: false,
    allLeads: false,
    crmSettings: false,
  },
};
const SUPER_EMAIL = "team@buzingbee.com";
// Services a user handles; same keys as the website's enquiry forms
const SERVICES = [
  "web-development",
  "mobile-app",
  "ai-ml",
  "seo",
  "social-media",
  "ppc",
  "email-marketing",
  "branding",
  "ecommerce",
];

const adminSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true, // one per company (index below)
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    role: {
      type: String,
      enum: ROLES,
      default: "admin",
      index: true,
    },
    // CRM people: the company's owner may do everything in it, office people go by
    // their role. Neither set: BuzingBee's own user (the switches below) or a telecaller.
    isOwner: { type: Boolean, default: false },
    crmRole: { type: mongoose.Schema.Types.ObjectId, ref: "Role", default: null },
    phone: { type: String, trim: true, default: "" },
    services: { type: [{ type: String, enum: SERVICES }], default: [] },
    // BuzingBee's own people: the role the super admin gave them, what it allows (kept here
    // too, so nobody has to look the role up; officeRoleController keeps them the same), and a
    // list of their own instead of the role's, when they have one
    officeRole: { type: mongoose.Schema.Types.ObjectId, ref: "OfficeRole", default: null },
    permissions: { type: [String], default: undefined },
    ownPermissions: { type: [String], default: undefined },
    // Neither: the older switches. Finance, the CRM (access.crm first), and one per FEATURES entry
    showBills: { type: Boolean, default: true },
    showCrm: { type: Boolean, default: false },
    access: Object.fromEntries([...FEATURES, "crm"].map((f) => [f, { type: Boolean, default: null }])),
    // The dashboard as they arranged it (homeController WIDGETS); unset: the default one
    dashboard: { type: [String], default: undefined },
    // The Leads page as they arranged it (leadController saveView): { order, hidden, board, own } of the stage arrows
    leadView: { type: mongoose.Schema.Types.Mixed, default: undefined },
    // Printed on invoices for this admin's personal clients
    payment: {
      bankAccountName: { type: String, trim: true, default: "" },
      bankName: { type: String, trim: true, default: "" },
      bankAccountNumber: { type: String, trim: true, default: "" },
      bankIfsc: { type: String, trim: true, uppercase: true, default: "" },
      upiId: { type: String, trim: true, lowercase: true, default: "" },
    },
    // Telecaller setup (set on the Telecallers page). Lead calls only count from
    // the allotted phone and SIM; calls from any other phone/SIM are rejected.
    telecaller: {
      enabled: { type: Boolean, default: false },
      callingNumber: { type: String, trim: true, default: "" }, // the work SIM they call leads from (phone = personal)
      salary: { type: Number, min: 0, default: 0 }, // per month, ₹
      incentivePct: { type: Number, min: 0, max: 100, default: 0 }, // % of won deal value
      bindPhone: { type: Boolean, default: true }, // off: any phone; on: the allotted one (set itself from the calling number)
      device: { type: mongoose.Schema.Types.ObjectId, ref: "Device", default: null },
      simId: { type: String, trim: true, default: "" }, // the phone's SIM (call-log phone account id)
      appCallsOnly: { type: Boolean, default: false }, // only calls placed from the BuzingBee app are kept
      empId: { type: String, trim: true, default: "" }, // "EMP001", given when they become a telecaller
      joinedOn: { type: Date, default: null },
      salaryDay: { type: Number, min: 1, max: 28, default: 1 }, // last month's slip is made on this day
      paidLeaves: { type: Number, min: 0, max: 31, default: 0 }, // free leave days per month
      weekOffs: { type: [Number], default: [0] }, // weekly days off, 0 = Sunday … 6 = Saturday
    },
    // Sign-ins issued before this are rejected (sign-in is by WhatsApp or email
    // code only; there are no passwords). Name kept for existing records.
    passwordChangedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

adminSchema.pre("save", function () {
  // Pin super admin to the designated email, no matter what role was passed in
  if (this.email === SUPER_EMAIL) this.role = "super";
  // A new email or phone is a new way in: sign-ins from before it end. Whole seconds, like a token's iat
  if (!this.isNew && (this.isModified("email") || this.isModified("phone"))) this.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
});

adminSchema.plugin(companyScoped);
adminSchema.index({ company: 1, username: 1 }, { unique: true });

module.exports = sharedModel("Admin", adminSchema);
module.exports.ROLES = ROLES;
module.exports.SERVICES = SERVICES;
module.exports.SUPER_EMAIL = SUPER_EMAIL;
// Names are display only (sign-in is by code): letters in any script, digits, spaces, . ' - _
// With at least one letter, so a phone number never stands for a person in the lists
module.exports.validName = (name) => /^(?=.*\p{L})[\p{L}\p{M}\p{N}_ .'-]{2,60}$/u.test(name);
// Has nothing but the CRM: every client's people, and anyone on a CRM role. The rest
// are BuzingBee's own users, whose permissions cover the website and finance too.
const isCrmOnly = (admin) => !isHomeId(admin.company) || Boolean(admin.crmRole);
module.exports.isCrmOnly = isCrmOnly;
// What the CRM checks read from a user; select these whenever canUseCrm is asked
module.exports.CRM_FIELDS = "role officeRole permissions ownPermissions showBills showCrm access company isOwner crmRole telecaller.enabled";
const listOf = (admin) => admin?.ownPermissions ?? admin?.permissions;
// Leads and telecallers belong to the CRM's clients. Of BuzingBee's own people only a telecaller
// from before that has them, in the phone app.
const canUseCrm = (admin) => {
  if (!admin) return false;
  if (isCrmOnly(admin)) return Boolean(admin.isOwner || admin.crmRole || admin.telecaller?.enabled);
  return Boolean(admin.telecaller?.enabled) && (admin.access?.crm ?? (admin.role !== "team" || admin.showCrm === true));
};
module.exports.canUseCrm = canUseCrm;
// A telecaller, not an admin who also takes calls: that one counts as office
const isTelecaller = (admin) => Boolean(admin?.telecaller?.enabled) && admin.role === "team";
module.exports.isTelecaller = isTelecaller;
// A client's telecallers have the phone app and the CRM's website. One of BuzingBee's own has the app
// only, never its back office.
const isAppOnly = (admin) => isTelecaller(admin) && isHomeId(admin.company);
module.exports.isAppOnly = isAppOnly;
// May this account sign in there? "app" is the field app (telecallers only). "crm" is
// the CRM app, one address for everyone a client has: owner, office and telecallers;
// BuzingBee's own people never. They have super / admin / team by role.
module.exports.canSignInAt = (admin, portal) => {
  if (portal === "app") return Boolean(admin.telecaller?.enabled) && canUseCrm(admin);
  if (isAppOnly(admin)) return false;
  const role = admin.role || "admin";
  // canUseCrm: not a client's former telecaller, who has no office login
  if (portal === "crm") return !isHomeId(admin.company) && canUseCrm(admin);
  if (isCrmOnly(admin)) return false;
  return role === portal;
};
// Every permission this person has. crmRole must be populated (name permissions access).
const permissionsOf = (admin) => {
  if (admin && isCrmOnly(admin)) {
    if (admin.isOwner) return CLIENT;
    if (admin.crmRole) return Role.permissionsOf(admin.crmRole);
    return admin.telecaller?.enabled ? TELECALLER : [];
  }
  const calls = admin?.telecaller?.enabled && canUseCrm(admin) ? [...TELECALLER, "everyone.read"] : [];
  if (admin?.role === "super") return [...OFFICE, ...calls];
  // a list saved while the panel had leads still names them
  if (listOf(admin)) return [...listOf(admin).filter((key) => OFFICE.includes(key)), ...calls];
  const defaults = ROLE_DEFAULTS[admin?.role] || ROLE_DEFAULTS.team;
  const switches = Object.fromEntries(FEATURES.map((f) => [f, (admin?.access?.[f] ?? defaults[f]) === true]));
  return [...fromSwitches({ ...switches, finance: admin?.showBills !== false }), ...calls];
};
// The same as the panels and `can` read it: { "leads.read": true, ..., crm, finance }
const accessFor = (admin) => {
  const list = permissionsOf(admin);
  return { ...Object.fromEntries(list.map((key) => [key, true])), finance: list.some(isFinance), crm: canUseCrm(admin) };
};
module.exports.accessFor = accessFor;
// May this signed-in user do it? can(req.admin, "leads.delete"). req.admin carries `access`
// from sign-in; without it (internal callers) it is worked out here.
module.exports.can = (admin, permission) => (admin?.access || accessFor(admin))[permission] === true;
// Lists and totals over the whole team, not just their own work
module.exports.seesEveryone = (admin) => ["everyone.read", "calls.read"].every((p) => module.exports.can(admin, p));
// Whoever is given a lead must be able to open it (crmRole populated)
module.exports.canTakeLeads = (admin) => Boolean(admin) && accessFor(admin)["leads.read"] === true;
// .populate(Admin.ROLE_FIELDS) before accessFor and canTakeLeads
module.exports.ROLE_FIELDS = [{ path: "crmRole", select: "name permissions access" }, { path: "officeRole", select: "name" }];
// Why these can't be used for this person, or null. Names repeat between companies,
// not inside one; an email is one sign-in, so it is unique everywhere.
// ponytail: BuzingBee's and the clients' people are in two databases, so two accounts made in the
// same instant could share one; a table of taken emails if that ever happens
module.exports.taken = async ({ id = null, username, email }) => {
  if (await module.exports.exists({ _id: { $ne: id }, username })) return "Someone with this name already exists";
  if (await inEither(() => module.exports.exists({ _id: { $ne: id }, email }))) return "This email already has an account";
  return null;
};

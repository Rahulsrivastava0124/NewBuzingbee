const mongoose = require("mongoose");

const ROLES = ["super", "admin", "team"];
// Features the super admin can switch on or off per user (Finance and CRM keep their
// own showBills / showCrm switches). A null switch means "the role's default".
const FEATURES = [
  "content", // blogs and case studies
  "enquiries", // website enquiries
  "analytics", // site traffic
  "users", // edit team members
  "hr", // telecallers, their leaves and payslips
  "devices", // field phones: list, revoke, restore
  "allLeads", // reassign and delete leads; every user's calls, recordings and tasks
  "crmSettings", // lead fields, stages and sources
  "companyClients", // company clients and their bills (inside Finance)
  "personalClients", // the user's own personal clients and their bills (inside Finance)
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
      unique: true,
      trim: true,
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
    phone: { type: String, trim: true, default: "" },
    services: { type: [{ type: String, enum: SERVICES }], default: [] },
    // Super admin decides who can see bills (the whole Finance section)
    showBills: { type: Boolean, default: true },
    // The sales CRM (crm.buzingbee.com and the Leads tab), as first stored for team
    // members. access.crm, once the super admin sets it, decides for every role.
    showCrm: { type: Boolean, default: false },
    // One switch per FEATURES entry (see the list above for what each covers)
    access: Object.fromEntries([...FEATURES, "crm"].map((f) => [f, { type: Boolean, default: null }])),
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
      designation: { type: String, trim: true, default: "" },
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
});

module.exports = mongoose.model("Admin", adminSchema);
module.exports.ROLES = ROLES;
module.exports.SERVICES = SERVICES;
module.exports.SUPER_EMAIL = SUPER_EMAIL;
module.exports.FEATURES = FEATURES;
// Names are display only (sign-in is by code): letters in any script, digits, spaces, . ' - _
module.exports.validName = (name) => /^[\p{L}\p{N}_ .'-]{2,60}$/u.test(name);
// The super admin always; others as the super admin set it. Never set: admins have
// it, team members go by the older showCrm switch.
const canUseCrm = (admin) =>
  Boolean(admin) &&
  (admin.role === "super" || (admin.access?.crm ?? (admin.role !== "team" || admin.showCrm === true)));
module.exports.canUseCrm = canUseCrm;
// Telecallers work in the field app only, never the web panel. An admin who also takes
// calls keeps the panel.
const isAppOnly = (admin) => Boolean(admin?.telecaller?.enabled) && admin.role === "team";
module.exports.isAppOnly = isAppOnly;
// May this account sign in there? "app" is the field app (telecallers only), "crm" anyone
// with CRM access, and super / admin / team each take their own role
module.exports.canSignInAt = (admin, portal) => {
  if (portal === "app") return Boolean(admin.telecaller?.enabled) && canUseCrm(admin);
  if (isAppOnly(admin)) return false;
  if (portal === "crm") return canUseCrm(admin);
  return (admin.role || "admin") === portal;
};
// What a user may actually use: the super admin everything, others their own
// switches, falling back to their role's default
module.exports.accessFor = (admin) => {
  const all = admin?.role === "super";
  const defaults = ROLE_DEFAULTS[admin?.role] || ROLE_DEFAULTS.team;
  const access = Object.fromEntries(
    FEATURES.map((f) => [f, all || (admin?.access?.[f] ?? defaults[f]) === true]),
  );
  access.finance = all || admin?.showBills !== false;
  access.crm = canUseCrm(admin);
  return access;
};
// May this signed-in user use a feature? req.admin carries `access` from sign-in;
// without it (internal callers) the role's defaults apply.
module.exports.can = (admin, feature) =>
  (admin?.access || module.exports.accessFor(admin))[feature] === true;

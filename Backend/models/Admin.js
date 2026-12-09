const mongoose = require("mongoose");

const ROLES = ["super", "admin", "team"];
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
    // Team members only get the sales CRM (crm.buzingbee.com and the Leads tab)
    // when the super admin allows it; super admin and admins always have it
    showCrm: { type: Boolean, default: false },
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
      salary: { type: Number, min: 0, default: 0 }, // per month, ₹
      incentivePct: { type: Number, min: 0, max: 100, default: 0 }, // % of won deal value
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
module.exports.canUseCrm = (admin) => Boolean(admin) && (admin.role !== "team" || admin.showCrm === true);

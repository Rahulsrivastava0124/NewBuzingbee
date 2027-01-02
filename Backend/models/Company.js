const mongoose = require("mongoose");
const { crmModel } = require("../utils/tenant");
const { GRACE_DAYS, PLANS } = require("../services/crmPlans");

// A business using the CRM, made in BuzingBee's panel. Its people, leads and calls carry this
// id in `company`. BuzingBee's own back office is not one (utils/tenant.js HOME_ID): to use the
// CRM itself, BuzingBee is onboarded like everyone else, with `own` set.
const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    logoUrl: { type: String, default: "" }, // at the top of their CRM; the name shows without it
    contact: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, lowercase: true, default: "" },
    },
    // Who their invoices are made out to; the owner fills it (the name above until then)
    // ponytail: read as it is now, so an old invoice shows a later change; copy it onto the bill if that matters
    billing: {
      name: { type: String, trim: true, default: "" },
      gstin: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
    },
    // what Meta showed as their WhatsApp balance, and when they wrote it here (services/whatsappWallet.js)
    metaWallet: { amount: { type: Number, default: 0 }, at: { type: Date, default: null }, byName: { type: String, default: "" } },
    own: { type: Boolean, default: false }, // BuzingBee's: every bill is marked paid in cash as it is made
    demo: { type: Boolean, default: false }, // the one shown to buyers: its empty pages have examples (CRM useDemo)
    plan: { type: String, enum: ["trial", ...Object.keys(PLANS)], required: true },
    paused: { type: Boolean, default: false }, // stopped by BuzingBee: nobody can sign in
    // The price agreed with this company, so a new price list never changes it
    months: { type: Number, default: 0 },
    perMonth: { type: Number, default: 0 },
    telecallers: { type: Number, default: null }, // most telecallers allowed; null = no limit
    officeLogins: { type: Number, default: null }, // owner included
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: "" }, // BuzingBee's own, the client never sees it
  },
  { timestamps: true },
);

const DAY_MS = 86400000;
// "active" | "trial" | "due" (plan over, still working for a week) | "ended" (can look, can't change) | "paused"
companySchema.statics.stateOf = (c, now = new Date()) => {
  if (c.paused) return "paused";
  if (!c.endsAt) return "active";
  if (now <= c.endsAt) return c.plan === "trial" ? "trial" : "active";
  return c.plan !== "trial" && now - c.endsAt <= GRACE_DAYS * DAY_MS ? "due" : "ended";
};

module.exports = crmModel("Company", companySchema);

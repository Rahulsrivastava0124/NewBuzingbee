const mongoose = require("mongoose");
const { HOME_ID, isHomeId } = require("../utils/tenant");
const { GRACE_DAYS } = require("../services/crmPlans");

// A business using the CRM. Made in BuzingBee's panel; BuzingBee itself is the first one
// (its id is HOME_ID). Its people, leads and calls carry this id in `company`.
const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    logoUrl: { type: String, default: "" }, // at the top of their CRM; the name shows without it
    contact: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, lowercase: true, default: "" },
    },
    // own: BuzingBee's own use, no bill and no end date
    plan: { type: String, enum: ["own", "trial", "start"], required: true },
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

module.exports = mongoose.model("Company", companySchema);
Object.assign(module.exports, { HOME_ID, isHomeId });

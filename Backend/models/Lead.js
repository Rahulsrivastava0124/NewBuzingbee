const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");
const Admin = require("./Admin");

const TEMPERATURES = ["hot", "warm", "cold", "not-qualified"];
const BUDGET_TYPES = ["disclosed", "estimated", "unknown"];
const INTEREST_LEVELS = ["high", "medium", "low"];
// "conversation" = actually spoke with them (counts toward meaningful conversations);
// call/message/email are outreach attempts
const ACTIVITY_TYPES = ["call", "message", "email", "conversation", "meeting", "note"];
const CONTACT_TYPES = ["call", "message", "email", "conversation", "meeting"];

// Follow-up cadence, in days after the first contact: Day 1 second attempt,
// Day 3 value follow-up, Day 5–7 call/message, Day 10–14 final active follow-up
const CADENCE_DAYS = [1, 3, 6, 12];
const NURTURE_DAYS = 30;
const DAY_MS = 86400000;

const activitySchema = new mongoose.Schema({
  type: { type: String, enum: ACTIVITY_TYPES, required: true },
  note: { type: String, trim: true, default: "" },
  at: { type: Date, default: Date.now },
  by: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  byName: { type: String, default: "" },
  auto: { type: Boolean, default: false }, // logged from the synced call log, not by the agent
  callRecord: { type: mongoose.Schema.Types.ObjectId, ref: "CallRecord", default: null }, // the SIM call, for its recording
});

const leadSchema = new mongoose.Schema(
  {
    leadId: { type: String },
    businessName: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    // source, industry, stage, lostReason, services (products) and the custom fields
    // come from the admin-managed lists in services/leadOptions.js
    source: { type: String, trim: true, default: "other" },
    industry: { type: String, trim: true, default: "" },
    services: { type: [String], default: [] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", index: true },
    // A second person who works it too: they see, call and change it like the owner. What is counted for a
    // person (reports, won leads, a telecaller's incentive) stays the owner's, or it would be counted twice
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    assignedAt: { type: Date, default: null }, // when it was last given to someone; empty on leads from before this was kept

    temperature: { type: String, enum: TEMPERATURES, default: "cold", index: true },
    disqualifyReason: { type: String, trim: true, default: "" },
    stage: { type: String, default: "new", index: true },
    budget: {
      type: { type: String, enum: BUDGET_TYPES, default: "unknown" },
      amount: { type: Number, min: 0, default: null },
    },

    firstContactAt: { type: Date, default: null },
    lastContactAt: { type: Date, default: null },
    contactAttempts: { type: Number, default: 0 },
    nextFollowUpAt: { type: Date, default: null, index: true },
    followUpSentFor: { type: Date, default: null }, // the follow-up time WhatsApp already wrote for (services/whatsappSend.js)
    meetingAt: { type: Date, default: null },
    proposalValue: { type: Number, min: 0, default: null },
    // Follows the stage: won/lost close the deal, everything else is open
    dealStatus: { type: String, enum: ["open", "won", "lost"], default: "open", index: true },
    wonAt: { type: Date, default: null }, // when it was won (telecaller incentive month)
    lostReason: { type: String, trim: true, default: "" },
    nextAction: { type: String, trim: true, default: "" },

    // Handover to the closer
    currentMarketing: { type: String, trim: true, default: "" },
    mainProblem: { type: String, trim: true, default: "" },
    decisionMaker: { type: String, trim: true, default: "" },
    interest: { type: String, enum: [...INTEREST_LEVELS, ""], default: "" },
    doNotContact: { type: Boolean, default: false },
    // Said yes to offers on WhatsApp: when, and where. No campaign goes to anyone else (services/whatsappOffers.js)
    offers: {
      yes: { type: Boolean, default: false },
      how: { type: String, trim: true, maxlength: 100, default: "" },
      at: { type: Date, default: null },
      byName: { type: String, default: "" },
    },

    // First time the lead reached these stages (weekly targets count them)
    qualifiedAt: { type: Date, default: null },
    meetingBookedAt: { type: Date, default: null },
    proposalSentAt: { type: Date, default: null },

    enquiry: { type: mongoose.Schema.Types.ObjectId, ref: "Enquiry", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
    example: { type: Boolean }, // made up, in the demo company (services/demoData.js)
    activities: { type: [activitySchema], default: [] },
    // Values of the admin-defined lead fields: { <field value>: string | number }
    custom: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  },
  { timestamps: true },
);

// Has `stage` reached the stage marked with this weekly-target milestone? The stage
// list (in order: new, active..., won, lost) is admin-managed, so it is passed in.
// Won counts as past every open stage; lost reaches nothing.
const reached = (stage, milestone, stages) => {
  if (stage === "lost") return false;
  const order = stages.map((s) => s.value).filter((v) => v !== "lost");
  const target = stages.find((s) => s.milestone === milestone);
  const at = order.indexOf(stage);
  return Boolean(target) && at >= 0 && at >= order.indexOf(target.value);
};

const isClosed = (lead) =>
  lead.doNotContact ||
  lead.temperature === "not-qualified" ||
  lead.stage === "won" ||
  lead.stage === "lost";
// The same for the database: leads that still need work ("All open" on the Leads page)
const OPEN = { dealStatus: "open", temperature: { $ne: "not-qualified" }, doNotContact: { $ne: true } };

// Next follow-up from the cadence, or null once the lead needs no more chasing.
// Day 0 (no contact yet) is due straight away.
const suggestFollowUp = (lead, now = new Date()) => {
  if (isClosed(lead)) return null;
  if (!lead.firstContactAt || !lead.contactAttempts) return now;
  const offset = CADENCE_DAYS[lead.contactAttempts - 1];
  if (offset !== undefined) return new Date(new Date(lead.firstContactAt).getTime() + offset * DAY_MS);
  return new Date(new Date(lead.lastContactAt || now).getTime() + NURTURE_DAYS * DAY_MS);
};

leadSchema.pre("validate", async function () {
  // required here, not at the top: the options service requires this model
  const stages = await require("../services/leadOptions").getStages();
  if (!stages.some((s) => s.value === this.stage)) this.invalidate("stage", "Choose a stage from the list");
  if (this.temperature === "not-qualified" && !this.disqualifyReason) {
    this.invalidate("disqualifyReason", "Give a reason for marking the lead not qualified");
  }
  if (this.stage === "lost" && !this.lostReason) {
    this.invalidate("lostReason", "Choose why the deal was lost");
  }
  this.dealStatus = this.stage === "won" || this.stage === "lost" ? this.stage : "open";
  if (this.dealStatus !== "won") this.wonAt = null;
  else if (!this.wonAt) this.wonAt = new Date();

  const now = new Date();
  if (this.partner && String(this.partner) === String(this.owner)) this.partner = null;
  if (this.isModified("owner") || (this.partner && this.isModified("partner"))) this.assignedAt = now;
  if (!this.qualifiedAt && reached(this.stage, "qualified", stages)) this.qualifiedAt = now;
  if (!this.meetingBookedAt && reached(this.stage, "meeting", stages)) this.meetingBookedAt = now;
  if (!this.proposalSentAt && reached(this.stage, "proposal", stages)) this.proposalSentAt = now;
  // Open leads always have a next follow-up; closed ones never do
  if (isClosed(this)) this.nextFollowUpAt = null;
  else if (!this.nextFollowUpAt) this.nextFollowUpAt = suggestFollowUp(this, now);
});

// Records a contact (call, message, meeting...) and moves the follow-up along the cadence
leadSchema.methods.logActivity = function ({ type, note, at, by, byName, auto = false, callRecord = null }) {
  const when = at ? new Date(at) : new Date();
  this.activities.push({ type, note, at: when, by, byName, auto, callRecord });
  if (!CONTACT_TYPES.includes(type)) return;
  if (!this.firstContactAt) this.firstContactAt = when;
  if (!this.lastContactAt || when > this.lastContactAt) this.lastContactAt = when;
  this.contactAttempts += 1;
  if (this.stage === "new") this.stage = "contacted";
  this.nextFollowUpAt = suggestFollowUp(this, when);
};

leadSchema.plugin(companyScoped);
leadSchema.index({ company: 1, leadId: 1 }, { unique: true });

// The leads someone works, as the owner or the second person. In an $and, so a query it is spread
// into can have its own $or (a search) without this one being lost
const workedBy = (id) => ({ $and: [{ $or: [{ owner: id }, { partner: id }] }] });

module.exports = crmModel("Lead", leadSchema);
Object.assign(module.exports, {
  // Which leads a signed-in user may open: their own, or everyone's
  visibleTo: (admin) => (Admin.can(admin, "everyone.read") ? {} : workedBy(admin.id)),
  workedBy,
  TEMPERATURES,
  BUDGET_TYPES,
  INTEREST_LEVELS,
  ACTIVITY_TYPES,
  CONTACT_TYPES,
  CADENCE_DAYS,
  suggestFollowUp,
  isClosed,
  OPEN,
});

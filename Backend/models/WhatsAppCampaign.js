const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

const STATUSES = ["draft", "scheduled", "sending", "completed", "stopped"];

// One approved template to many leads (services/whatsappCampaigns.js)
const campaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // as it was when chosen, to be shown; it is read again from Meta before it goes
    template: { id: String, name: String, category: String, language: String },
    // which leads: any of each list, an empty one is all. days: added in the last so many, 0 = ever
    audience: { stages: [String], sources: [String], products: [String], days: { type: Number, default: 0 } },
    // what goes in each blank, as in WhatsAppAccount.welcome
    fills: { type: [{ _id: false, part: String, name: String, from: String, text: String }], default: [] },
    status: { type: String, enum: STATUSES, required: true, index: true },
    sendAt: { type: Date, default: null },
    listed: { type: Boolean, default: false }, // who gets it is written down (WhatsAppCampaignPerson)
    doneAt: { type: Date, default: null },
    problem: { type: String, default: "" }, // why it stopped by itself
    byName: { type: String, default: "" },
  },
  { timestamps: true },
);
campaignSchema.plugin(companyScoped);

module.exports = crmModel("WhatsAppCampaign", campaignSchema);
module.exports.STATUSES = STATUSES;

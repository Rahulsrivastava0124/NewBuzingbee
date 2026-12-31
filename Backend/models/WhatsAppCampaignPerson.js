const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// Someone a campaign goes to, written down when it starts. What became of the message after it
// left (delivered, read, answered) is on the WhatsAppMessage of the same wamid
const personSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "WhatsAppCampaign", required: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead" },
    name: { type: String, default: "" },
    phone: { type: String, required: true }, // with 91, as Meta takes it
    // sending: taken by a server right now, so another one can't send it too
    state: { type: String, enum: ["waiting", "sending", "sent", "failed", "skipped"], default: "waiting" },
    error: { type: String, default: "" },
    wamid: { type: String, default: "" },
  },
  { timestamps: true },
);
personSchema.plugin(companyScoped);
personSchema.index({ campaign: 1, phone: 1 }, { unique: true }); // one message each
personSchema.index({ campaign: 1, state: 1 });

module.exports = crmModel("WhatsAppCampaignPerson", personSchema);

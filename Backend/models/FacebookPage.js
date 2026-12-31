const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A client's Facebook Page, whose lead forms (Facebook and Instagram ads) fill the CRM
// (services/facebookLeads.js)
const facebookPageSchema = new mongoose.Schema(
  {
    pageId: { type: String, required: true, unique: true }, // Meta's; a webhook finds the company by it
    name: { type: String, default: "" },
    tokenEncrypted: { type: String, required: true }, // utils/secretBox.js
    tokenEndsAt: { type: Date, default: null }, // null = doesn't end
    source: { type: String, default: "other" }, // the lead source its leads get
    service: { type: String, default: "" }, // the product its leads want, when the form doesn't ask
    seenTo: { type: Date, required: true }, // every lead until then is here; what was missed is looked for after it
    checkedAt: { type: Date, default: Date.now }, // when Meta was last asked about it (checkPages)
    problem: { type: String, default: "" }, // what Meta said when a lead could not be read
    lost: { type: Boolean, default: false }, // Meta no longer lets us in: join again
    connectedBy: { type: String, default: "" },
  },
  { timestamps: true },
);
facebookPageSchema.plugin(companyScoped);

module.exports = crmModel("FacebookPage", facebookPageSchema);

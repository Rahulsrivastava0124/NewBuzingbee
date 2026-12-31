const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// Which of Meta's leads are in the CRM already. Meta tells about one more than once, and one that
// was deleted here must not come back
const facebookLeadSchema = new mongoose.Schema({
  leadgenId: { type: String, required: true }, // Meta's
  page: { type: mongoose.Schema.Types.ObjectId, ref: "FacebookPage", required: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null }, // null while it is being made
  takenAt: { type: Date, required: true },
});
facebookLeadSchema.plugin(companyScoped);
facebookLeadSchema.index({ company: 1, leadgenId: 1 }, { unique: true });
facebookLeadSchema.index({ company: 1, page: 1, takenAt: -1 });

module.exports = crmModel("FacebookLead", facebookLeadSchema);

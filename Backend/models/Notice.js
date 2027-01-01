const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// One line under the CRM's bell, for one person (services/notices.js). Gone by itself after 30 days.
const noticeSchema = new mongoose.Schema(
  {
    to: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    type: { type: String, default: "" }, // what it opens: "lead", "task" (a call asked for), "leave"
    title: { type: String, required: true },
    body: { type: String, default: "" },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);
noticeSchema.index({ to: 1, createdAt: -1 });
noticeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 86400 });
noticeSchema.plugin(companyScoped);

module.exports = crmModel("Notice", noticeSchema);

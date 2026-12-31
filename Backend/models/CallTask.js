const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

const STATUSES = ["open", "seen", "done", "cancelled"];

// "Call this lead" assigned by a manager to a CRM user. The field app lists the
// assignee's open tasks; logging a call outcome for the lead (or acking "done")
// closes it.
const callTaskSchema = new mongoose.Schema(
  {
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    dueAt: { type: Date, default: Date.now },
    status: { type: String, enum: STATUSES, default: "open" },
    outcome: { type: String, trim: true, default: "" },
    seenAt: { type: Date, default: null },
    doneAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// An agent's open tasks, soonest first.
callTaskSchema.index({ assignee: 1, status: 1, dueAt: 1 });

callTaskSchema.plugin(companyScoped);

module.exports = crmModel("CallTask", callTaskSchema);
module.exports.STATUSES = STATUSES;
module.exports.OPEN = ["open", "seen"];

const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A day (or half day) a telecaller was on leave. Leaves past the telecaller's
// free leaves for the month cut a day's salary each on the salary slip.
const leaveSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // India date, "2026-12-09"
    half: { type: Boolean, default: false },
    reason: { type: String, trim: true, maxlength: 200, default: "" },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    // Applied from the app: pending until a manager approves. Only approved
    // leaves count on the salary slip.
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "approved" },
  },
  { timestamps: true },
);
leaveSchema.index({ admin: 1, date: 1 }, { unique: true });

leaveSchema.plugin(companyScoped);

module.exports = crmModel("Leave", leaveSchema);

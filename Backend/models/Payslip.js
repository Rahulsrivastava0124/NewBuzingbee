const mongoose = require("mongoose");

// A telecaller's salary slip for one month: a snapshot of the numbers at the
// time it was made (made on their salary date, or again by a manager).
const payslipSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ }, // "2026-12"
    salary: { type: Number, default: 0 },
    daysInMonth: { type: Number, default: 30 },
    leaveDays: { type: Number, default: 0 },
    paidLeaves: { type: Number, default: 0 }, // free leaves allowed that month
    unpaidLeaves: { type: Number, default: 0 },
    leaveDeduction: { type: Number, default: 0 },
    incentivePct: { type: Number, default: 0 },
    wonValue: { type: Number, default: 0 },
    incentive: { type: Number, default: 0 },
    net: { type: Number, default: 0 },
    converted: { type: [{ _id: false, leadId: String, businessName: String, value: Number }], default: [] },
    leaves: { type: [{ _id: false, date: String, half: Boolean, reason: String }], default: [] },
    auto: { type: Boolean, default: false }, // made on the salary date (not by a manager)
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
payslipSchema.index({ admin: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("Payslip", payslipSchema);

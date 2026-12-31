const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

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
    // The month's work, for the slip's view (slips made before this was added have none)
    stats: {
      type: {
        _id: false,
        calls: Number, // every call captured by the app
        connected: Number,
        talkSec: Number, // total talk time of connected calls
        avgSec: Number, // average connected call
        leadsCalled: Number, // different leads called
        newLeads: Number, // leads they got that month
        won: Number,
        lost: Number,
        open: Number, // their open leads when the slip was made
      },
      default: null,
    },
    paidAt: { type: Date, default: null }, // null = not paid yet
    auto: { type: Boolean, default: false }, // made on the salary date (not by a manager)
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
payslipSchema.index({ admin: 1, month: 1 }, { unique: true });

payslipSchema.plugin(companyScoped);

module.exports = crmModel("Payslip", payslipSchema);

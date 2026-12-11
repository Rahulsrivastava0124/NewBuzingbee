const mongoose = require("mongoose");
const { BILLING } = require("../utils/billingCycle");

// Master list of what BuzingBee sells. The super admin keeps it; invoice line items
// pick from it (description and rate are copied onto the invoice, so editing a
// service later never changes invoices already made).
const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: "", maxlength: 500 },
    // SAC code for GST on services (e.g. 998361 for advertising services)
    sac: { type: String, trim: true, default: "" },
    rate: { type: Number, min: 0, default: 0 },
    unit: { type: String, trim: true, default: "", maxlength: 40 },
    // one-time, monthly or yearly; copied onto invoice line items picked from it
    billing: { type: String, enum: BILLING, default: "one-time" },
    // hidden from the invoice picker, kept for the record
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true },
);

serviceSchema.index({ name: 1 });

module.exports = mongoose.model("Service", serviceSchema);

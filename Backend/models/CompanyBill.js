const mongoose = require("mongoose");

// How the money comes in. Older bills may still say upi, bank or other
const METHODS = ["online", "cash"];

// What a company owes BuzingBee for the CRM, and when it was paid. Only BuzingBee's
// own panel reads these (not separated by company: the client never sees another's bill because
// no client route touches this model).
const companyBillSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    lines: { type: [{ _id: false, label: String, amount: Number }], default: [] },
    subtotal: { type: Number, required: true },
    gst: { type: Number, required: true },
    total: { type: Number, required: true },
    months: { type: Number, default: 0 }, // plan time it pays for
    paidOn: { type: Date, default: null }, // null = not paid yet
    method: { type: String, enum: ["", ...METHODS, "upi", "bank", "other"], default: "" },
    reference: { type: String, trim: true, maxlength: 100, default: "" },
    byName: { type: String, default: "" }, // who made it
    paidByName: { type: String, default: "" }, // who marked it paid
  },
  { timestamps: true },
);

module.exports = mongoose.model("CompanyBill", companyBillSchema);
module.exports.METHODS = METHODS;

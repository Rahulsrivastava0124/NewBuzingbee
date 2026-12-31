const mongoose = require("mongoose");
const { crmModel, acrossCompanies } = require("../utils/tenant");
const { nextSequence } = require("./Counter");

// How the money comes in. Older bills may still say upi, bank or other
const METHODS = ["online", "cash"];

// What a company owes BuzingBee for the CRM, and when it was paid. Not separated by company:
// BuzingBee's own panel reads them all, a client's owner only theirs (crmPlanController, which
// names the company in every query).
const companyBillSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    number: { type: String }, // CRM-2026-0001, from giveNumbers
    lines: { type: [{ _id: false, label: String, amount: Number }], default: [] },
    subtotal: { type: Number, required: true },
    gst: { type: Number, required: true },
    total: { type: Number, required: true },
    months: { type: Number, default: 0 }, // plan time it pays for
    from: { type: Date, default: null }, // and which: unset on one-time work and on the first bills
    until: { type: Date, default: null },
    paidOn: { type: Date, default: null }, // null = not paid yet
    method: { type: String, enum: ["", ...METHODS, "upi", "bank", "other"], default: "" },
    reference: { type: String, trim: true, maxlength: 100, default: "" },
    byName: { type: String, default: "" }, // who made it
    paidByName: { type: String, default: "" }, // who marked it paid
  },
  { timestamps: true },
);

// Every bill without a number gets the next one of its year, oldest first. Called once a bill is
// made, and before they are shown (the first ones were made before there were numbers).
// ponytail: one at a time inside this process, so no number is skipped; two servers would need a lock in the database
const numberAll = async (Bill) => {
  for (const b of await Bill.find({ number: null }).sort({ createdAt: 1 }).select("createdAt").lean()) {
    const year = b.createdAt.getFullYear();
    const number = `CRM-${year}-${String(await acrossCompanies(() => nextSequence(`crm-invoice-${year}`))).padStart(4, "0")}`;
    await Bill.updateOne({ _id: b._id, number: null }, { $set: { number } }); // never changed once given
  }
};
let turn = Promise.resolve();
companyBillSchema.statics.giveNumbers = function () {
  turn = turn.catch(() => {}).then(() => numberAll(this));
  return turn;
};

module.exports = crmModel("CompanyBill", companyBillSchema);
module.exports.METHODS = METHODS;

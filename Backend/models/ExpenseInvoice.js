const mongoose = require("mongoose");

// The uploaded invoice/receipt file for an expense. Kept in its own collection
// (not on the Expense) so listing expenses never loads file bytes, and not in
// the public /uploads folder because bills are private: it is only served
// through the signed-in GET /finance/expenses/:id/invoice route.
const expenseInvoiceSchema = new mongoose.Schema(
  {
    expense: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expense",
      required: true,
      unique: true,
    },
    data: { type: Buffer, required: true },
    mimetype: { type: String, required: true },
    filename: { type: String, default: "invoice" },
    size: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ExpenseInvoice", expenseInvoiceSchema);

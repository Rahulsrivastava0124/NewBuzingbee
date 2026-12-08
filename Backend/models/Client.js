const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    // Contact person
    name: { type: String, required: true, trim: true },
    designation: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    // Company and billing: billingName is the legal name printed on invoices
    company: { type: String, trim: true, default: "" },
    billingName: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    pincode: { type: String, trim: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    pan: { type: String, trim: true, uppercase: true, default: "" },
    // Uploaded files (signed agreement, final proposal, ...). Only the details live
    // here; the bytes are in ClientDocument so listing clients never loads them.
    documents: [
      {
        kind: { type: String, enum: ["agreement", "proposal", "image", "other"], default: "other" },
        filename: String,
        mimetype: String,
        size: Number,
        uploadedAt: Date,
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
      },
    ],
    notes: { type: String, default: "" },
    // Team member (admin account) responsible for this client
    managedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
      index: true,
    },
    // Who added the client; admin/team see only clients they added or manage.
    // Older clients have none, so only their manager (and the super admin) see them.
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
      index: true,
    },
    // Personal clients are visible only to their manager and the super admin
    personal: { type: Boolean, default: false },
  },
  { timestamps: true },
);

clientSchema.index({ name: "text", company: "text", email: "text" });

module.exports = mongoose.model("Client", clientSchema);

const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// A paper kept for a telecaller. Private: sent only by the signed-in
// GET /mobile/admin/telecallers/:id/documents/:docId, to people with HR access.
// Lists leave `data` out, so they never load the files.
const telecallerDocumentSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    kind: { type: String, enum: ["aadhaar", "other"], required: true },
    filename: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
  },
  { timestamps: true },
);

telecallerDocumentSchema.plugin(companyScoped);

module.exports = crmModel("TelecallerDocument", telecallerDocumentSchema);

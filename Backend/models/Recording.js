const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// One per uploaded call-audio file. The bytes live in R2; this row holds the
// key and metadata. Playback is via a short-lived signed GET url.
const recordingSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    call: { type: mongoose.Schema.Types.ObjectId, ref: "CallRecord", required: true, unique: true },
    r2Key: { type: String, required: true },
    bytes: { type: Number, min: 0, default: 0 },
    mimeType: { type: String, default: "application/octet-stream" },
    durationSec: { type: Number, min: 0, default: 0 },
    capturedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

recordingSchema.plugin(companyScoped);

module.exports = crmModel("Recording", recordingSchema);

const mongoose = require("mongoose");

// One per installed field-app instance. Company-issued, MDM-managed phones.
// Recording can only be uploaded after consentRecordingAt is set.
const deviceSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    deviceId: { type: String, required: true, trim: true },
    model: { type: String, trim: true, default: "" },
    osVersion: { type: String, trim: true, default: "" },
    appVersion: { type: String, trim: true, default: "" },
    fcmToken: { type: String, trim: true, default: "" },
    mdmEnrolled: { type: Boolean, default: false },
    consentRecordingAt: { type: Date, default: null },
    lastSeenAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// A phone belongs to one admin; the same physical id under a different admin is
// a different row (re-assigned device).
deviceSchema.index({ admin: 1, deviceId: 1 }, { unique: true });

deviceSchema.virtual("revoked").get(function () {
  return Boolean(this.revokedAt);
});
deviceSchema.virtual("hasConsent").get(function () {
  return Boolean(this.consentRecordingAt);
});

module.exports = mongoose.model("Device", deviceSchema);

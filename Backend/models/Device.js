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

    // Health reported by the phone's capture service after every sync pass, so
    // managers can see which phones stopped syncing or recording.
    lastHeartbeatAt: { type: Date, default: null },
    // India-local date ("2026-12-06") the morning follow-up push was sent.
    digestSentOn: { type: String, default: "" },
    health: {
      lastSyncOk: { type: Boolean, default: false },
      pending: { type: Number, default: 0 },
      uploaded: { type: Number, default: 0 },
      quarantined: { type: Number, default: 0 },
      lastCallAt: { type: Date, default: null }, // newest call-log row synced
      lastRecordingAt: { type: Date, default: null }, // newest recording uploaded
      permissions: {
        callLog: { type: Boolean, default: false },
        audio: { type: Boolean, default: false },
        callPhone: { type: Boolean, default: false },
        notifications: { type: Boolean, default: false },
      },
      recorderConfigured: { type: Boolean, default: false },
      batteryExempt: { type: Boolean, default: false },
    },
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

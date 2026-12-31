const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

// Where the phone was at a check-in (Android location, plus the area name the
// phone looked up). Kept until a newer fix arrives.
const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    accuracyM: { type: Number, default: null }, // radius in metres
    at: { type: Date, required: true }, // when the phone got the fix
    place: { type: String, trim: true, default: "" }, // e.g. "Andheri West, Mumbai"
  },
  { _id: false },
);

// One per installed field-app instance. Company-issued, MDM-managed phones.
// Recording can only be uploaded after consentRecordingAt is set.
const deviceSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    deviceId: { type: String, required: true, trim: true },
    // Android ID: the same for this phone across reinstalls of the app (same
    // signing key), so a reinstall reuses this row instead of adding a new phone.
    hardwareId: { type: String, trim: true, default: "" },
    phoneNumbers: { type: [String], default: [] }, // the SIM numbers, when the SIM card has them
    // The phone's SIMs, as the call log names them (id = PHONE_ACCOUNT_ID)
    sims: {
      type: [{ _id: false, id: String, label: String, number: String }],
      default: [],
    },
    rejectedCalls: { type: Number, default: 0 }, // calls refused: not the telecaller's allotted phone/SIM
    lastRejectedAt: { type: Date, default: null },
    model: { type: String, trim: true, default: "" },
    deviceName: { type: String, trim: true, default: "" }, // name set on the phone, e.g. "Rahul's S25"
    osVersion: { type: String, trim: true, default: "" },
    appVersion: { type: String, trim: true, default: "" },
    fcmToken: { type: String, trim: true, default: "" },
    mdmEnrolled: { type: Boolean, default: false },
    consentRecordingAt: { type: Date, default: null },
    lastSeenAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: null }, // last sign-in on this phone
    location: { type: locationSchema, default: null },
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
        location: { type: Boolean, default: false },
        backgroundLocation: { type: Boolean, default: false }, // "Allow all the time"
        microphone: { type: Boolean, default: false }, // for in-app call recording
      },
      recorderConfigured: { type: Boolean, default: false },
      inAppRecorder: { type: Boolean, default: false }, // BuzingBee records calls itself (accessibility service on)
      batteryExempt: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);

// A phone belongs to one admin; the same physical id under a different admin is
// a different row (re-assigned device).
deviceSchema.index({ admin: 1, deviceId: 1 }, { unique: true });
deviceSchema.index({ admin: 1, hardwareId: 1 });

deviceSchema.virtual("revoked").get(function () {
  return Boolean(this.revokedAt);
});
deviceSchema.virtual("hasConsent").get(function () {
  return Boolean(this.consentRecordingAt);
});

const last10 = (n) => String(n || "").replace(/\D/g, "").slice(-10);

// The SIM in one of these phones whose number is the calling number, as
// { device, simId }; a phone that only lists the number (SIM not named) binds
// the phone alone. Null when nothing matches or the number is unknown.
// ponytail: many SIMs don't report their number; then the manager picks by hand.
deviceSchema.statics.matchCallingNumber = (devices, callingNumber) => {
  const want = last10(callingNumber);
  if (want.length < 10) return null;
  for (const d of devices) {
    const sim = (d.sims || []).find((s) => last10(s.number) === want);
    if (sim) return { device: d._id, simId: sim.id };
  }
  const d = devices.find((x) => (x.phoneNumbers || []).some((n) => last10(n) === want));
  return d ? { device: d._id, simId: "" } : null;
};

deviceSchema.plugin(companyScoped);

module.exports = crmModel("Device", deviceSchema);

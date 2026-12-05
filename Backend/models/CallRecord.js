const mongoose = require("mongoose");

const DIRECTIONS = ["outbound", "inbound", "missed"];
const OUTCOMES = ["", "connected", "no-answer", "busy", "wrong-number", "switched-off"];

// One per SIM call captured by the field app. Matched to a Lead by phoneLast10
// when possible, else lead:null and surfaced for "Convert to lead".
const callRecordSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, index: true },
    device: { type: mongoose.Schema.Types.ObjectId, ref: "Device", required: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },

    direction: { type: String, enum: DIRECTIONS, required: true },
    phone: { type: String, trim: true, default: "" },
    phoneLast10: { type: String, trim: true, default: "", index: true },

    startedAt: { type: Date, required: true },
    durationSec: { type: Number, min: 0, default: 0 },
    simId: { type: String, trim: true, default: "" },
    outcome: { type: String, enum: OUTCOMES, default: "" },

    recording: { type: mongoose.Schema.Types.ObjectId, ref: "Recording", default: null },

    // The device's own call-log row id. Makes re-sync idempotent per device.
    sourceCallId: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

// Idempotent sync: the same device can POST the same call-log row twice safely.
callRecordSchema.index({ device: 1, sourceCallId: 1 }, { unique: true });
// Recent-calls list, newest first per admin.
callRecordSchema.index({ admin: 1, startedAt: -1 });

const last10 = (phone) => String(phone || "").replace(/\D/g, "").slice(-10);

module.exports = mongoose.model("CallRecord", callRecordSchema);
Object.assign(module.exports, { DIRECTIONS, OUTCOMES, last10 });

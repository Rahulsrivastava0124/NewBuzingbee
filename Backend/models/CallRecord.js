const mongoose = require("mongoose");
const { companyScoped, crmModel } = require("../utils/tenant");

const DIRECTIONS = ["outbound", "inbound", "missed"];
const OUTCOMES = ["", "connected", "no-answer", "busy", "wrong-number", "switched-off"];
// What happened, worked out automatically from the phone's call log (callResult).
const RESULTS = ["connected", "not-answered", "missed", "rejected", "blocked"];

// Result of a captured call. Android can't tell whether an unanswered outgoing
// call was declined by the other person or just rang out: both are "not-answered".
// Rows from older app versions have no callType; direction + duration decide.
const callResult = ({ direction, callType, durationSec }) => {
  if (callType === "rejected") return "rejected"; // this phone declined an incoming call
  if (callType === "blocked") return "blocked";
  if (callType === "missed" || callType === "voicemail" || direction === "missed") return "missed";
  if (direction === "outbound" && !(Number(durationSec) > 0)) return "not-answered";
  return "connected";
};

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
    outcome: { type: String, enum: OUTCOMES, default: "" }, // what the agent logged
    result: { type: String, enum: [...RESULTS, ""], default: "" }, // detected from the call log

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

callRecordSchema.plugin(companyScoped);

module.exports = crmModel("CallRecord", callRecordSchema);
Object.assign(module.exports, { DIRECTIONS, OUTCOMES, RESULTS, callResult, last10 });

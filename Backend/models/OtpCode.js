const mongoose = require("mongoose");

// One-time codes sent over WhatsApp to verify an enquiry phone number.
// Only an HMAC of the code is stored; MongoDB deletes the row once it expires.
const otpCodeSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, index: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

// Takes one of a code's tries, in one step so that requests sent together can't share it.
// Gives how many are now used, or 0 when none were left
otpCodeSchema.statics.takeTry = async function (record, max) {
  const now = await this.findOneAndUpdate({ _id: record._id, attempts: { $lt: max } }, { $inc: { attempts: 1 } }, { returnDocument: "after" });
  return now?.attempts || 0;
};

module.exports = mongoose.model("OtpCode", otpCodeSchema);

const mongoose = require("mongoose");
const { HOME_ID, currentCompany, companyKey, sharedModel } = require("../utils/tenant");

const counterSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 },
});

const Counter = sharedModel("Counter", counterSchema);

// Atomically increments and returns the next value. `floor` lifts the counter to
// at least that value first (used to seed from numbers that already exist).
const nextSequence = async (key, floor = 0) => {
  if (floor > 0) {
    await Counter.updateOne(
      { key },
      { $max: { seq: floor } },
      { upsert: true },
    ).catch((err) => {
      // A concurrent upsert can race on the unique key; the doc then exists.
      if (err.code !== 11000) throw err;
    });
  }
  const doc = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { returnDocument: "after", upsert: true },
  );
  return doc.seq;
};

// The next lead number of the current company: BuzingBee's "BB045", a client's "L045"
const nextLeadId = async () =>
  `${String(currentCompany()) === String(HOME_ID) ? "BB" : "L"}${String(await nextSequence(companyKey("lead"))).padStart(3, "0")}`;

module.exports = Counter;
module.exports.nextLeadId = nextLeadId;
module.exports.nextSequence = nextSequence;

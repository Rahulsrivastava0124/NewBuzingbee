// Who may be written to with an offer. These rules are the CRM's own, no client can switch them off:
// only someone who said yes, never after STOP, and at most 2 in a week.
const WhatsAppMessage = require("../models/WhatsAppMessage");

const WEEK = 7 * 86400000;
const PER_WEEK = 2;

// A message that is nothing but one of these words. START takes a STOP back
const STOP = /^\W*(stop|stop promotions?|unsubscribe|band karo|बंद करो|बंद करें|रोको)\W*$/iu;
const START = /^\W*(start|subscribe|शुरू करो|शुरू करें)\W*$/iu;
const wordOf = (text) => (STOP.test(text) ? "stop" : START.test(text) ? "start" : "");

// The numbers whose last word was STOP; one number, or everyone's
const stopped = async (phone) => {
  const rows = await WhatsAppMessage.aggregate([
    { $match: { word: { $in: ["stop", "start"] }, ...(phone && { phone }) } },
    { $sort: { at: 1, _id: 1 } }, // Meta gives whole seconds
    { $group: { _id: "$phone", word: { $last: "$word" } } },
  ]);
  return new Set(rows.filter((r) => r.word === "stop").map((r) => r._id));
};

// The numbers that got as many offers this week as anyone may; one number, or everyone's
const hadEnough = async (phone, now = new Date()) => {
  const rows = await WhatsAppMessage.aggregate([
    { $match: { direction: "out", campaign: { $ne: null }, status: { $ne: "failed" }, at: { $gte: new Date(now - WEEK) }, ...(phone && { phone }) } },
    { $group: { _id: "$phone", n: { $sum: 1 } } },
  ]);
  return new Set(rows.filter((r) => r.n >= PER_WEEK).map((r) => r._id));
};

// Someone wrote: it counts as the answer to the last offer they got, if that was this week. STOP stays
const answered = (phone, word) =>
  WhatsAppMessage.findOneAndUpdate(
    { phone, direction: "out", campaign: { $ne: null }, at: { $gte: new Date(Date.now() - WEEK) } },
    [{ $set: { answer: { $cond: [{ $eq: ["$answer", "stop"] }, "stop", word === "stop" ? "stop" : "reply"] } } }],
    { sort: { at: -1 }, updatePipeline: true },
  );

module.exports = { PER_WEEK, wordOf, stopped, hadEnough, answered };

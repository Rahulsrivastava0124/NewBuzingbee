// Morning push: "You have N follow-ups due today", once a day per phone, from
// 9:30 India time. Follow-up dates are mostly date-only (stored at noon) or set
// by the contact cadence, so a morning summary beats pushing at odd hours.
// Called every minute by the scheduler in index.js; cheap once today's batch is sent.
const Device = require("../models/Device");
const Lead = require("../models/Lead");
const { isPushEnabled, notifyAdmin } = require("./pushService");
const { acrossCompanies } = require("../utils/tenant");

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+5:30, no DST
const DIGEST_AT_MIN = 9 * 60 + 30; // 9:30 am

// India-local calendar date ("2026-12-06") and minutes since local midnight.
const istClock = (now = new Date()) => {
  const local = new Date(now.getTime() + IST_OFFSET_MS);
  return {
    date: local.toISOString().slice(0, 10),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    // End of the India-local day, as a real instant.
    endOfDay: new Date(Date.parse(`${local.toISOString().slice(0, 10)}T23:59:59.999Z`) - IST_OFFSET_MS),
  };
};

const digestMessage = (count) => ({
  title: "Today's follow-ups",
  body: count === 1 ? "You have 1 follow-up due today." : `You have ${count} follow-ups due today.`,
  data: { type: "followups" },
});

const runFollowUpDigest = async (now = new Date()) => {
  if (!isPushEnabled()) return;
  const clock = istClock(now);
  if (clock.minutes < DIGEST_AT_MIN) return;

  const pending = await Device.find({
    revokedAt: null,
    fcmToken: { $nin: ["", null] },
    digestSentOn: { $ne: clock.date },
  }).select("admin");
  if (!pending.length) return;

  const admins = [...new Set(pending.map((d) => String(d.admin)))];
  for (const adminId of admins) {
    const count = await Lead.countDocuments({
      ...Lead.workedBy(adminId),
      nextFollowUpAt: { $ne: null, $lte: clock.endOfDay },
    });
    if (count > 0) await notifyAdmin(adminId, digestMessage(count));
  }
  // Mark every phone done for today, including those with nothing due.
  await Device.updateMany({ _id: { $in: pending.map((d) => d._id) } }, { $set: { digestSentOn: clock.date } });
};

// Every company's phones; each person is only ever told about their own leads
module.exports = { runFollowUpDigest: (now) => acrossCompanies(() => runFollowUpDigest(now)), _internals: { istClock, digestMessage, DIGEST_AT_MIN } };

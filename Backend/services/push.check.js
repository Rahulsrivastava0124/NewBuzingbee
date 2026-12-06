// Run: node services/push.check.js  (no database, no network)
// Covers push's pure logic: the FCM message shape, dead-token detection, the
// India-time clock behind the 9:30 digest, and that everything is a no-op until
// Firebase is configured.
const assert = require("assert");

// Make sure no real credentials are picked up from the environment.
delete process.env.FIREBASE_PROJECT_ID;
delete process.env.FIREBASE_CLIENT_EMAIL;
delete process.env.FIREBASE_PRIVATE_KEY;

const push = require("./pushService");
const digest = require("./followUpDigest");

(async () => {
  // ---- FCM message: data values are strings, high priority, default channel ----
  const { buildMessage, isDeadToken } = push._internals;
  const msg = buildMessage("tok", { title: "T", body: "B", data: { type: "task", n: 3, skip: null } });
  assert.deepStrictEqual(msg.message.data, { type: "task", n: "3" }, "data stringified, nulls dropped");
  assert.strictEqual(msg.message.token, "tok");
  assert.strictEqual(msg.message.android.priority, "high");
  assert.strictEqual(msg.message.android.notification.channel_id, "default");

  // ---- dead tokens are recognised, other failures are not ----
  assert.ok(isDeadToken(404, {}));
  assert.ok(isDeadToken(400, { error: { status: "INVALID_ARGUMENT" } }));
  assert.ok(isDeadToken(403, { error: { details: [{ errorCode: "UNREGISTERED" }] } }));
  assert.ok(!isDeadToken(500, { error: { status: "INTERNAL" } }), "server errors keep the token");

  // ---- India clock: 04:00 UTC is 09:30 IST ----
  const { istClock, digestMessage, DIGEST_AT_MIN } = digest._internals;
  const c = istClock(new Date("2026-12-06T04:00:00Z"));
  assert.strictEqual(c.date, "2026-12-06");
  assert.strictEqual(c.minutes, DIGEST_AT_MIN, "9:30 IST");
  assert.strictEqual(c.endOfDay.toISOString(), "2026-12-06T18:29:59.999Z", "IST midnight in UTC");
  // 20:00 UTC is already the next day in India
  assert.strictEqual(istClock(new Date("2026-12-06T20:00:00Z")).date, "2026-12-07");
  assert.strictEqual(digestMessage(1).body, "You have 1 follow-up due today.");
  assert.strictEqual(digestMessage(4).body, "You have 4 follow-ups due today.");

  // ---- disabled until configured: no DB or network touched ----
  assert.strictEqual(push.isPushEnabled(), false);
  assert.strictEqual(await push.notifyAdmin("someone", { title: "x", body: "y" }), 0);
  await digest.runFollowUpDigest(new Date("2026-12-06T05:00:00Z")); // returns early, no DB

  console.log("push: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

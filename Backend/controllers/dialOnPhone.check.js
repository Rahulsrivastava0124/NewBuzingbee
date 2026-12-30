// Run: node controllers/dialOnPhone.check.js  (no database)
// The web "Call" button: the signed-in user's own phone, waiting on /dial/next, calls the lead.
const assert = require("assert");
const line = require("../services/dialLine");
Object.assign(line.T, { hold: 400, gap: 300, answer: 300 });

const Lead = require("../models/Lead");
const Admin = require("../models/Admin");
const Device = require("../models/Device");
const LEAD_ID = "6accce58a1c5368f1a629acd";
const lead = { _id: LEAD_ID, businessName: "Sharma Traders", phone: "+91 98765 43210" };
Lead.findOne = (q) => ({ select: async () => (q._id === LEAD_ID ? lead : null) });
const admins = { T1: {}, T2: {} };
Admin.findById = (id) => ({ select: async () => admins[id] });
const phones = { p1: { _id: "p1" }, p2: { _id: "p2" }, off: { _id: "off", revokedAt: new Date() } };
Device.findOne = async ({ deviceId }) => phones[deviceId] || null;

const mobile = require("./mobileController");

const run = async (fn, req) => {
  const res = { statusCode: 200, on: (_e, f) => (res.gone = f) };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  req.res = res;
  await fn({ headers: {}, params: {}, body: {}, ...req }, res);
  return res;
};
const user = (id) => ({ id, role: "team", access: { "leads.read": true, "everyone.read": true } });
const press = (who = "T1", leadId = LEAD_ID) => run(mobile.dialOnPhone, { admin: user(who), body: { leadId } });
const wait = (phone, who = "T1") => run(mobile.nextDial, { admin: user(who), headers: { "x-bb-device-id": phone } });
const answer = (phone, id, said) =>
  run(mobile.answerDial, { admin: user("T1"), headers: { "x-bb-device-id": phone }, params: { id }, body: { said } });

(async () => {
  // the whole way: the phone waits, the button is pressed, the phone says it is calling
  let waits = wait("p1");
  let pressed = press();
  let got = (await waits).body.dial;
  assert.strictEqual(got.phone, "+91 98765 43210");
  assert.strictEqual((await answer("p2", got.id, "calling")).statusCode, 409, "another phone can't answer for it");
  assert.strictEqual((await answer("p1", got.id, "calling")).statusCode, 200);
  assert.strictEqual((await pressed).statusCode, 200);
  assert.strictEqual((await answer("p1", got.id, "calling")).statusCode, 409, "one press, one call");

  // pressed while the phone is between two requests
  pressed = press();
  await new Promise((r) => setTimeout(r, 50));
  got = (await wait("p1")).body.dial;
  await answer("p1", got.id, "busy");
  assert.strictEqual((await pressed).body.code, "BUSY");

  // a phone that lost its internet: the website says so, and the phone must not call later
  waits = wait("p1");
  pressed = press();
  got = (await waits).body.dial;
  assert.strictEqual((await pressed).body.code, "NO_ANSWER");
  assert.strictEqual((await answer("p1", got.id, "calling")).statusCode, 409, "too late to call");

  // never someone else's phone
  waits = wait("p1", "T2");
  assert.strictEqual((await press("T1")).body.code, "NO_PHONE");
  assert.strictEqual((await waits).body.dial, null, "nothing to call: the request just ends");

  // a telecaller tied to one phone and SIM: only that one rings
  admins.T1 = { telecaller: { enabled: true, device: "p2", simId: "89" } };
  const other = wait("p1");
  waits = wait("p2");
  const last = wait("p1");
  pressed = press();
  got = (await waits).body.dial;
  assert.strictEqual(got.simId, "89");
  await answer("p2", got.id, "calling");
  assert.strictEqual((await pressed).statusCode, 200);
  assert.deepStrictEqual([(await other).body.dial, (await last).body.dial], [null, null]);
  admins.T1 = {};

  // refusals
  assert.strictEqual((await wait("off")).statusCode, 403, "revoked");
  assert.strictEqual((await wait("unknown")).statusCode, 404);
  assert.strictEqual((await press("T1", "nope")).statusCode, 400);
  lead.doNotContact = true;
  assert.strictEqual((await press()).statusCode, 400, "do not contact");
  lead.doNotContact = false;
  lead.phone = "";
  assert.strictEqual((await press()).statusCode, 400, "no number");

  console.log("dial on phone: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

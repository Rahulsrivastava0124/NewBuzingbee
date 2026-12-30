// Run: node controllers/dialOnPhone.check.js  (no database, no Firebase)
// The web "Call" button: rings a lead from the signed-in user's own phone via push.
const assert = require("assert");

const push = require("../services/pushService");
const pushes = [];
let pushOn = true;
let phones = 1;
push.isPushEnabled = () => pushOn;
push.notifyAdmin = async (adminId, payload) => (pushes.push({ adminId, payload }), phones);

const Lead = require("../models/Lead");
const LEAD_ID = "6accce58a1c5368f1a629acd";
const leads = {
  [LEAD_ID]: { _id: LEAD_ID, businessName: "Sharma Traders", phone: "+91 98765 43210", owner: "T1" },
};
Lead.findOne = (q) => {
  const lead = leads[q._id];
  const visible = lead && (!q.owner || q.owner === lead.owner);
  return { select: async () => (visible ? lead : null) };
};

const mobile = require("./mobileController");

const fakeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};
const dial = async (admin, body) => {
  const res = fakeRes();
  await mobile.dialOnPhone({ admin, body }, res);
  return res;
};
const team = { id: "T1", role: "team", access: { "leads.read": true, "everyone.read": true } };

(async () => {
  // pushes to the caller's own phones, never anyone else's
  let res = await dial(team, { leadId: LEAD_ID });
  assert.strictEqual(res.statusCode, 200, JSON.stringify(res.body));
  assert.strictEqual(res.body.phones, 1);
  assert.strictEqual(pushes.at(-1).adminId, "T1");
  assert.strictEqual(pushes.at(-1).payload.data.type, "dial");
  assert.strictEqual(String(pushes.at(-1).payload.data.leadId), LEAD_ID);
  assert.strictEqual(pushes.at(-1).payload.title, "Call Sharma Traders");
  assert.ok(!JSON.stringify(pushes.at(-1).payload).includes("98765"), "the number stays out of the push");

  // any lead can be rung, always from the caller's own phone
  res = await dial({ id: "T2", role: "team", access: { "leads.read": true, "everyone.read": true } }, { leadId: LEAD_ID });
  assert.strictEqual(res.statusCode, 200, "another team member's lead");
  assert.strictEqual(pushes.at(-1).adminId, "T2");
  res = await dial({ id: "M1", role: "admin", access: { "leads.read": true, "everyone.read": true, "calls.read": true } }, { leadId: LEAD_ID });
  assert.strictEqual(res.statusCode, 200, "all-leads users may ring any lead");

  // refusals
  const before = pushes.length;
  assert.strictEqual((await dial(team, { leadId: "nope" })).statusCode, 400);
  leads[LEAD_ID].doNotContact = true;
  assert.strictEqual((await dial(team, { leadId: LEAD_ID })).statusCode, 400, "do not contact");
  leads[LEAD_ID].doNotContact = false;
  leads[LEAD_ID].phone = "";
  assert.strictEqual((await dial(team, { leadId: LEAD_ID })).statusCode, 400, "no number");
  leads[LEAD_ID].phone = "9876543210";
  pushOn = false;
  assert.strictEqual((await dial(team, { leadId: LEAD_ID })).statusCode, 503, "push not set up");
  assert.strictEqual(pushes.length, before, "nothing pushed when refused");

  // no phone signed in
  pushOn = true;
  phones = 0;
  res = await dial(team, { leadId: LEAD_ID });
  assert.strictEqual(res.statusCode, 409);
  assert.strictEqual(res.body.code, "NO_PHONE");

  console.log("dial on phone: all checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

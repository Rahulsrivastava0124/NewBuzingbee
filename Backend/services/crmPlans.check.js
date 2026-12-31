// Run: node services/crmPlans.check.js
// The CRM's prices, and what changing the plan part-way costs.
const assert = require("assert");
const { PLANS, featuresOf, move, priced, quote } = require("./crmPlans");

const DAY = 86400000;
const now = new Date("2027-01-01T00:00:00Z");
const total = (body, more) => quote(body, more).total;

// every price, with 18% GST
const prices = Object.fromEntries(Object.keys(PLANS).map((plan) => [plan, [1, 3, 6, 12].map((months) => total({ plan, months }))]));
assert.deepStrictEqual(prices, { start: [2360, 6372, 10620, 21240], boost: [3540, 9558, 15930, 31860], grow: [7080, 19116, 31860, 63720] });
assert.strictEqual(total({ plan: "boost", months: 3, extraTelecallers: 2 }), Math.round((8100 + 3000) * 1.18));
for (const plan of ["gold", "trial", "constructor", {}, null]) assert.ok(quote({ plan, months: 1 }).error, String(plan));
assert.ok(quote({ plan: "start", months: 2 }).error);

// a bigger plan has everything the smaller one has, and more
const has = (key) => featuresOf(key).filter((f) => f.included).map((f) => f.label);
assert.ok(!has("start").includes("Automation") && has("boost").includes("Automation") && !has("boost").includes("Campaigns") && has("grow").includes("Campaigns"));
assert.ok(has("start").every((f) => has("boost").includes(f)) && has("boost").every((f) => has("grow").includes(f)));

// 2 extra telecallers and half of about 2 months left: Startup at 1,800 and 1,000 more
const c = { plan: "start", perMonth: 1800, telecallers: 7, endsAt: new Date(+now + 30.44 * DAY) };
const up = move(c, "boost", false, now);
assert.deepStrictEqual([up.from, up.credit.amount], [now, 2800], "a bigger plan starts today");
const bill = quote({ plan: "boost", months: 3 }, up);
assert.deepStrictEqual([bill.subtotal, bill.gst, bill.total, bill.lines.at(-1).amount], [5300, 954, 6254, -2800]);
assert.ok(quote({ plan: "boost", months: 1 }, { credit: { label: "x", amount: 3001 } }).error, "never less than nothing");
assert.deepStrictEqual(quote({ templates: 1 }, up).subtotal, 2000, "one-time work has nothing taken off");
assert.deepStrictEqual(move(c, "start", false, now), { from: c.endsAt, credit: null }, "a renewal follows on");
assert.ok(move({ ...c, plan: "grow", telecallers: 20 }, "start", false, now).error, "a smaller plan waits");
assert.deepStrictEqual(move({ ...c, plan: "grow", endsAt: new Date(+now - 30 * DAY) }, "start", true, now), { from: now, credit: null }, "until theirs is over");
assert.deepStrictEqual(move({ ...c, plan: "trial" }, "grow", false, now), { from: c.endsAt, credit: null }, "after a free trial");

// as an invoice prints it
for (const name of ["Start", "Startup", "Boost Up", "Grow"]) assert.deepStrictEqual([priced({ label: `${name} plan, 3 months`, amount: 5400 }, 3).rate, priced({ label: `${name} plan, 3 months`, amount: 5400 }, 3).plan], [1800, true]);
assert.deepStrictEqual([priced(bill.lines.at(-1), 3).qty, priced(bill.lines.at(-1), 3).plan], [1, false]);
console.log("crmPlans.check: ok");

// Run: node controllers/crmAnalytics.check.js  (no database needed)
const assert = require("assert");
const { dayOf, dayRange } = require("../utils/days");
const { summarise } = require("./crmAnalyticsController")._internals;
const { LISTS } = require("../services/leadOptions");

// ---- Days: India's midnight, on any server ----
const now = new Date("2026-12-30T20:00:00Z"); // 31 December, 01:30 in India
const range = dayRange(7, now);
assert.strictEqual(dayOf(now), "2026-12-31");
assert.deepStrictEqual([range.keys[0], range.keys.at(-1), range.keys.length], ["2026-12-25", "2026-12-31", 7]);
assert.strictEqual(range.from.toISOString(), "2026-12-24T18:30:00.000Z");
assert.strictEqual(range.periodOf("2026-12-24T18:30:00Z"), "now");
assert.strictEqual(range.periodOf("2026-12-24T18:29:59Z"), null, "later than this time a week ago: compared with nothing");
assert.strictEqual(range.periodOf("2026-12-23T20:00:00Z"), "before");
assert.strictEqual(range.periodOf("2026-12-17T18:29:59Z"), null);
assert.strictEqual(range.periodOf(null), null);
assert.strictEqual(dayRange("999", now).days, 30, "only the ranges on offer");

// ---- The numbers ----
const at = (d) => new Date(`2026-12-${d}T06:00:00Z`);
const lead = (x) => ({ source: "website", owner: "asha", dealStatus: "open", createdAt: at(28), ...x });
const leads = [
  lead({}),
  lead({ firstContactAt: at(28), source: "referral" }),
  // won without a recorded first contact: still counts in every step before it
  lead({ dealStatus: "won", wonAt: at(29), proposalValue: 5000 }),
  // came long ago, won now: a deal of this week, not a lead of this week
  lead({ createdAt: new Date("2026-06-01"), dealStatus: "won", wonAt: at(29), owner: "ravi" }),
  lead({ createdAt: at(20) }),
];
const call = (x) => ({ day: "2026-12-29", hour: 11, admin: "ravi", period: "now", n: 10, answered: 4, seconds: 600, ...x });
const people = [
  { _id: "asha", username: "Asha" },
  { _id: "ravi", username: "Ravi", telecaller: { enabled: true } },
  { _id: "idle", username: "Idle", telecaller: { enabled: true } },
  { _id: "office", username: "Office" },
];
const out = summarise({
  leads, people, range, sources: LISTS.sources.defaults, stages: LISTS.stages.defaults,
  calls: [call({}), call({ hour: 17, n: 5, answered: 5 }), call({ period: "before", n: 7, answered: 1 }), call({ period: null, n: 99 })],
});
assert.deepStrictEqual(out.now, { leads: 3, calls: 15, answered: 9, won: 2, wonValue: 5000 });
assert.deepStrictEqual(out.before, { leads: 1, calls: 7, answered: 1, won: 0, wonValue: 0 });
assert.deepStrictEqual(out.steps.map((s) => s.n), [3, 2, 1, 1, 1, 1]);
assert.deepStrictEqual(out.sources, [{ label: "Website", leads: 2, won: 1 }, { label: "Referral", leads: 1, won: 0 }]);
assert.deepStrictEqual(out.hours, [{ hour: 11, calls: 10, answered: 4 }, { hour: 17, calls: 5, answered: 5 }]);
assert.deepStrictEqual(out.daily.find((d) => d.date === "2026-12-29"), { date: "2026-12-29", leads: 0, calls: 15, answered: 9 });
assert.deepStrictEqual(out.people.map((p) => [p.name, p.calls, p.won]), [["Ravi", 15, 1], ["Asha", 0, 1], ["Idle", 0, 0]], "an office login with nothing is left out");
// a company that dropped a stage has one step less
const short = summarise({ leads, calls: [], people: [], range, sources: [], stages: LISTS.stages.defaults.filter((s) => s.milestone !== "meeting") });
assert.deepStrictEqual(short.steps.map((s) => s.label), ["New leads", "Contacted", "Qualified", "Proposal sent", "Won"]);
assert.deepStrictEqual(short.steps.map((s) => [s.stage, s.place]), [["new", 0], ["contacted", 1], ["qualified", 2], ["proposal-sent", 3], ["won", 5]], "a step has its stage's colour on the board");

console.log("crmAnalytics.check: all ok");

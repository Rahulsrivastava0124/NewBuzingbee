// Run: node controllers/crmAnalytics.check.js  (no database needed)
const assert = require("assert");
const { dayOf, dayRange, monthRange } = require("../utils/days");
const { summarise, tabulate } = require("./crmAnalyticsController")._internals;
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

// ---- Today alone: by its hours so far, against yesterday up to this time ----
const todayOnly = summarise({
  leads: [lead({ createdAt: new Date("2026-12-30T18:40:00Z") }), lead({ createdAt: new Date("2026-12-30T18:20:00Z") }), lead({ createdAt: new Date("2026-12-29T19:00:00Z") })],
  calls: [call({ day: "2026-12-31", hour: 1, n: 2, answered: 1 })], people: [], range: dayRange(1, now), sources: [], stages: LISTS.stages.defaults,
});
assert.deepStrictEqual([todayOnly.now.leads, todayOnly.before.leads], [1, 1], "late last night is neither");
assert.deepStrictEqual(todayOnly.daily, [{ hour: 0, leads: 1, calls: 0, answered: 0 }, { hour: 1, leads: 0, calls: 2, answered: 1 }]);

// ---- Reports: whole months, as India counts them ----
const year = monthRange("", "", now); // `now` is already 31 December in India
assert.deepStrictEqual([year.months.length, year.months[0], year.months.at(-1)], [12, "2026-01", "2026-12"]);
assert.deepStrictEqual([year.from.toISOString(), year.to.toISOString()], ["2025-12-31T18:30:00.000Z", "2026-12-31T18:30:00.000Z"]);
assert.deepStrictEqual([year.days.length, year.days[0], year.days.at(-1)], [365, "2026-01-01", "2026-12-31"]);
const feb = monthRange("2026-02", "2026-02", now);
assert.deepStrictEqual([feb.months, feb.days.length, feb.days.at(-1)], [["2026-02"], 28, "2026-02-28"]);
assert.strictEqual(monthRange("2027-01", "2027-01", new Date("2027-01-05T10:00:00Z")).days.length, 5, "days still to come are left out");
for (const [from, to] of [["2027-05", "2027-09"], ["2020-01", "2026-12"], ["2026-13", "x"], ["2026-12", "2026-99"]]) {
  const r = monthRange(from, to, now);
  assert.ok(r.months.length >= 1 && r.months.length <= 12 && r.months.at(-1) <= "2026-12", `${from} to ${to}`);
}

const staff = people.map((p) => ({ ...p, role: "team" }));
const booked = [
  ...leads,
  // came in October, booked in November, won in December: each counts in its own month
  lead({ createdAt: new Date("2026-10-05"), meetingBookedAt: new Date("2026-11-30T18:29:00Z"), proposalSentAt: new Date("2026-11-30T18:30:00Z"), dealStatus: "won", wonAt: at("02"), proposalValue: 700, owner: null, source: "" }),
  lead({ createdAt: new Date("2026-10-06"), owner: "gone", wonAt: at("03") }), // has a date, but is not won any more
];
const made = [call({}), call({ day: "2026-11-02", n: 5, answered: 5 }), call({ day: "2026-12-01", admin: "gone", n: 2, answered: 0, seconds: 0 })];
const table = (by, r = year) => tabulate({ by, range: r, leads: booked, calls: made, people: staff, sources: LISTS.sources.defaults });
const pick = (rows, ...keys) => rows.map((r) => keys.map((k) => r[k]));
assert.deepStrictEqual(
  pick(table("month"), "key", "leads", "calls", "meetings", "proposals", "won", "wonValue"),
  [["2026-06", 1, 0, 0, 0, 0, 0], ["2026-07", 0, 0, 0, 0, 0, 0], ["2026-08", 0, 0, 0, 0, 0, 0], ["2026-09", 0, 0, 0, 0, 0, 0], ["2026-10", 2, 0, 0, 0, 0, 0], ["2026-11", 0, 5, 1, 0, 0, 0], ["2026-12", 4, 12, 0, 1, 3, 5700]],
  "from the first month with something in it, the empty ones between kept",
);
assert.deepStrictEqual(pick(table("person"), "name", "caller", "leads", "calls", "won"), [
  ["Ravi", true, 1, 15, 1],
  ["Removed user", true, 1, 2, 0],
  ["Asha", false, 4, 0, 1],
  ["Not assigned", false, 1, 0, 1],
  ["Idle", true, 0, 0, 0],
]);
assert.deepStrictEqual(pick(table("source"), "name", "leads", "calls", "won"), [["Website", 5, 0, 2], ["Not said", 1, 0, 1], ["Referral", 1, 0, 0]]);
const adds = (rows, k) => rows.reduce((n, r) => n + r[k], 0);
for (const k of ["leads", "meetings", "proposals", "won", "wonValue"]) {
  assert.strictEqual(new Set(["month", "day", "person", "source"].map((by) => adds(table(by), k))).size, 1, `${k} adds up the same in every report`);
}
const nothing = tabulate({ by: "month", range: year, leads: [], calls: [] });
assert.deepStrictEqual(pick(nothing, "key", "leads"), [["2026-12", 0]], "a new company sees this month");

console.log("crmAnalytics.check: all ok");

// node src/pages/crm/callerStages.check.js: a telecaller's six stages hold every lead once
import assert from "node:assert";
import { arrowTest, callerStages, inOrder, moved } from "./pipelineStages.js";

const s = (value, milestone = "") => ({ value, label: value, milestone });
const look = (...stages) => {
  const { list, shown } = callerStages(stages);
  for (const { value } of stages) assert.ok(list.some((x) => x.value === shown[value]), `${value} is shown nowhere`);
  return [list.map((x) => x.label).join(", "), shown];
};
const ALL = "New leads, Follow up, Meeting booked, Negotiation, Converted, Closed";
const [start, end] = [[s("new"), s("contacted")], [s("won"), s("lost")]];

let [labels, shown] = look(...start, s("qualified", "qualified"), s("meeting-booked", "meeting"), s("proposal-sent", "proposal"), s("negotiation"), ...end);
assert.strictEqual(labels, ALL);
assert.deepStrictEqual([shown.qualified, shown["proposal-sent"], shown.won, shown.lost], ["contacted", "negotiation", "won", "lost"]);
// a company's own names, "contacted" moved to the end of the active ones
[labels, shown] = look(s("new"), s("site-visit", "meeting"), s("quote", "proposal"), s("trial"), s("contacted"), ...end);
assert.strictEqual(labels, ALL);
assert.deepStrictEqual([shown.contacted, shown["site-visit"], shown.quote], ["contacted", "site-visit", "trial"]);
// no meeting or talks at all, and a stage of their own
[labels, shown] = look(...start, s("warm-up"), ...end);
assert.strictEqual(labels, "New leads, Follow up, Converted, Closed");
assert.strictEqual(shown["warm-up"], "contacted");

// arrows dragged to another order: kept, a stage added since comes in after its neighbour, a deleted one is dropped
const order = (stages, saved) => inOrder(stages.map((v) => s(v)), saved).map((x) => x.value).join(" ");
assert.strictEqual(order(["new", "a", "b", "won"], []), "new a b won");
assert.strictEqual(order(["new", "a", "b", "won"], ["won", "b", "new", "a"]), "won b new a");
assert.strictEqual(order(["new", "a", "x", "b", "won"], ["won", "b", "gone", "a", "new"]), "won b a x new");
assert.strictEqual(order(["first", "new", "won"], ["won", "new"]), "first won new");
// one dragged on the board, where Lost isn't shown: Lost keeps its place
const move = (all, on, from, to) => moved(all.map((v) => s(v)), on.map((v) => s(v)), from, to).join(" ");
assert.strictEqual(move(["new", "lost", "a", "won"], ["new", "a", "won"], 0, 2), "a lost won new");
assert.strictEqual(move(["new", "a", "won", "lost"], ["new", "a", "won"], 2, 0), "won new a lost");

// an arrow of their own: the day starts at midnight here, and a lead from before assignedAt counts from when it was added
const now = new Date(2026, 2, 1, 9); // 1 March: yesterday is in another month
const picks = (arrow, lead) => arrowTest({ own: true, ...arrow }, (v) => v, now)({ stage: "new", temperature: "hot", ...lead });
const on = (month, date, hour = 0, min = 0) => new Date(2026, month, date, hour, min).toISOString();
assert.deepStrictEqual(["today", "yesterday", "week", "month"].map((when) => picks({ date: "added", when }, { createdAt: on(2, 1) })), [true, false, true, true]);
assert.deepStrictEqual(["today", "yesterday", "week", "month"].map((when) => picks({ date: "added", when }, { createdAt: on(1, 28, 23, 59) })), [false, true, true, false]);
assert.ok(!picks({ date: "added", when: "week" }, { createdAt: on(1, 22, 23, 59) }) && picks({ date: "added", when: "week" }, { createdAt: on(1, 23) }));
assert.ok(picks({ date: "assigned", when: "today" }, { createdAt: on(0, 5), assignedAt: on(2, 1, 8) }));
assert.ok(picks({ date: "assigned", when: "today" }, { createdAt: on(2, 1, 8) }) && !picks({ date: "contacted", when: "today" }, { lastContactAt: null }));
assert.ok(picks({ stage: "new", temperature: "hot" }, {}) && !picks({ stage: "new", temperature: "cold" }, {}) && !picks({ stage: "won" }, {}));
assert.ok(picks({ stage: ["won", "new"] }, {}) && !picks({ stage: ["won", "lost"] }, {}) && picks({ stage: [] }, {}));
assert.ok(arrowTest({ value: "new" }, (v) => v)({ stage: "new" }) && !arrowTest({ value: "won" }, (v) => v)({ stage: "new" }));
console.log("callerStages.check: ok");

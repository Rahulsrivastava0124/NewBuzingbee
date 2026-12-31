// node src/pages/crm/callerStages.check.js: a telecaller's six stages hold every lead once
import assert from "node:assert";
import { callerStages, inOrder } from "./pipelineStages.js";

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
console.log("callerStages.check: ok");

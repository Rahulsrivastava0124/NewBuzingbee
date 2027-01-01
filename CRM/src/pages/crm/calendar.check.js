// node src/pages/crm/calendar.check.js: every day of a month once, and each lead on its days
import assert from "node:assert";
import { byDay, dayKey, monthDays, timeOf } from "./calendar.js";

for (let m = 0; m < 36; m++) {
  const month = new Date(2026, m, 1);
  const days = monthDays(month);
  assert.ok(days.length % 7 === 0 && days[0].getDay() === 0 && days.at(-1).getDay() === 6, `whole weeks, ${m}`);
  const inside = days.filter((d) => d.getMonth() === month.getMonth());
  assert.strictEqual(inside.length, new Date(2026, m + 1, 0).getDate());
  assert.strictEqual(new Set(days.map(dayKey)).size, days.length);
}
const now = new Date(2027, 0, 5, 15);
const at = (d, h = 12, m = 0) => new Date(2027, 0, d, h, m).toISOString();
const open = { stage: "new", temperature: "hot" };
const days = byDay(
  [
    { ...open, _id: "a", nextFollowUpAt: at(5, 9), meetingAt: at(7, 11, 30) },
    { ...open, _id: "b", nextFollowUpAt: at(4) },
    { ...open, _id: "c", nextFollowUpAt: at(5, 0, 5) },
    { ...open, _id: "lost", stage: "lost", nextFollowUpAt: at(5), meetingAt: at(9) },
    { ...open, _id: "won", stage: "won", meetingAt: at(2) },
    { ...open, _id: "none" },
  ],
  "",
  now,
);
const look = (key) => (days[key] || []).map((e) => `${e.lead._id} ${e.kind}${e.late ? " late" : ""}`);
assert.deepStrictEqual(Object.keys(days).sort(), ["2027-01-02", "2027-01-04", "2027-01-05", "2027-01-07"]);
assert.deepStrictEqual(look("2027-01-05"), ["c followUp", "a followUp"], "by time, and earlier today is not late");
assert.deepStrictEqual(look("2027-01-04"), ["b followUp late"]);
assert.deepStrictEqual(look("2027-01-02"), ["won meeting"], "a meeting that was held stays");
assert.strictEqual(timeOf(days["2027-01-04"][0]), "", "a date without a time");
assert.match(timeOf(days["2027-01-07"][0]), /11:30/);
assert.match(timeOf(days["2027-01-05"][1]), /9:00/);
assert.strictEqual(timeOf({ kind: "followUp", at: new Date(2027, 0, 5, 1, 34, 12) }), "", "one nobody chose");
assert.deepStrictEqual(Object.keys(byDay([{ ...open, nextFollowUpAt: at(5), meetingAt: at(6) }], "meeting", now)), ["2027-01-06"]);
console.log("calendar: all checks passed");

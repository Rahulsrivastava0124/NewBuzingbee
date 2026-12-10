// Run: node services/overdueReminders.check.js  (no database or authkey.io needed: both stubbed)
const assert = require("assert");
process.env.AUTHKEY_API_KEY = "test-key";
process.env.AUTHKEY_OVERDUE_WID = "60001";
const Client = require("../models/Client");
const Invoice = require("../models/Invoice");
const { runOverdueReminders, _internals } = require("./overdueReminders");

const at = (iso) => new Date(iso);
const DUE = at("2026-12-20T00:00:00+05:30");

// fake invoices collection
let db = [];
let query = null;
Client.distinct = async () => ["personal-client"];
Invoice.find = (q) => {
  query = q;
  const rows = db.map((r) => ({ ...r, client: { ...r.client } }));
  const chain = { populate: () => chain, limit: async () => rows };
  return chain;
};
Invoice.updateOne = async (q, update) => {
  const row = db.find((r) => r._id === q._id);
  if (String(row.lastReminderAt ?? null) !== String(q.lastReminderAt)) return { modifiedCount: 0 };
  Object.assign(row, update.$set);
  return { modifiedCount: 1 };
};

let sent = [];
global.fetch = async (url) => {
  sent.push(Object.fromEntries(new URL(url).searchParams));
  return new Response('{"Message":"Submitted Successfully","LogID":"x"}', { status: 200 });
};
console.info = () => {};

const day = (date, time = "10:31:00") => {
  _internals.reset();
  return runOverdueReminders(at(`${date}T${time}+05:30`));
};
const row = (id, phone, extra = {}) => ({
  _id: id,
  number: `INV-${id}`,
  total: 10000,
  amountPaid: 1000,
  dueDate: DUE,
  lastReminderAt: null,
  remindersSent: 0,
  client: { name: "Rahul", phone, personal: false },
  ...extra,
});

(async () => {
  db = [row("a", "+91 95079 81942"), row("b", "12345")];

  // before 10:30 India time nothing happens
  _internals.reset();
  assert.strictEqual((await runOverdueReminders(at("2026-12-17T10:00:00+05:30"))).skipped, "not due");
  assert.strictEqual(query, null);

  // walk every day from 10 days before to 10 days after the due date
  const sentOn = [];
  for (let d = 10; d <= 30; d += 1) {
    const date = `2026-12-${String(d).padStart(2, "0")}`;
    const before = sent.length;
    await day(date);
    if (sent.length > before) sentOn.push(date);
  }
  // 3 reminders: 3 days before, 1 day after, 3 days after; the number without a valid mobile gets none
  assert.deepStrictEqual(sentOn, ["2026-12-17", "2026-12-21", "2026-12-23"]);
  assert.strictEqual(sent.length, 3);
  assert.strictEqual(db[0].remindersSent, 3);
  assert.deepStrictEqual(
    { mobile: sent[0].mobile, wid: sent[0].wid, 1: sent[0]["1"], 2: sent[0]["2"], 3: sent[0]["3"], 4: sent[0]["4"] },
    { mobile: "9507981942", wid: "60001", 1: "Rahul", 2: "INV-a", 3: "₹9,000", 4: "20 December 2026" },
  );
  // the query: unpaid, due within 3 days or past, no personal clients, fewer than 3 sent
  assert.deepStrictEqual(query.client, { $nin: ["personal-client"] });
  assert.deepStrictEqual(query.status, { $nin: ["draft", "cancelled", "paid"] });
  assert.deepStrictEqual(query.remindersSent, { $not: { $gte: 3 } });
  assert.strictEqual(query.dueDate.$lt.toISOString(), at("2027-01-03T00:00:00+05:30").toISOString());

  // an invoice raised after its due date: first reminder now, the next ones 2 days apart
  sent = [];
  db = [row("late", "9507981942", { dueDate: at("2026-12-01T00:00:00+05:30") })];
  const lateOn = [];
  for (const date of ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"]) {
    const before = sent.length;
    await day(date);
    if (sent.length > before) lateOn.push(date);
  }
  assert.deepStrictEqual(lateOn, ["2026-12-10", "2026-12-12", "2026-12-14"]);

  // once a day: a later tick the same day does nothing
  db = [row("c", "9507981942")];
  sent = [];
  await day("2026-12-17");
  assert.strictEqual((await runOverdueReminders(at("2026-12-17T15:00:00+05:30"))).skipped, "not due");
  assert.strictEqual(sent.length, 1);

  // an invoice another server already claimed is not sent twice
  db[0].lastReminderAt = null;
  db[0].remindersSent = 0;
  const stale = Invoice.find;
  Invoice.find = (q) => {
    const chain = stale(q);
    db[0].lastReminderAt = at("2026-12-21T10:30:00+05:30"); // claimed meanwhile
    return chain;
  };
  sent = [];
  await day("2026-12-21");
  assert.strictEqual(sent.length, 0);
  Invoice.find = stale;

  // switched off until the template id is set
  delete process.env.AUTHKEY_OVERDUE_WID;
  delete require.cache[require.resolve("./overdueReminders")];
  delete require.cache[require.resolve("../utils/whatsappOtp")];
  const fresh = require("./overdueReminders");
  assert.strictEqual((await fresh.runOverdueReminders(at("2026-12-21T11:00:00+05:30"))).skipped, "not set up");

  console.log("overdueReminders checks passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

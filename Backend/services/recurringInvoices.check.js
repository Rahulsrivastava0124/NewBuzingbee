// Run: node services/recurringInvoices.check.js  (no database)
// Repeat billing: line item billing + duration, and the job that makes each period's invoice.
const assert = require("assert");
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const { nextPeriod } = require("../utils/billingCycle");

mongoose.set("bufferCommands", false);

// ---- in-memory invoices ----
const store = new Map();
Invoice.find = (q) => ({
  limit: async () =>
    [...store.values()].filter(
      (i) =>
        !q.status.$nin.includes(i.status) &&
        i.items.some((it) => it.nextBillAt && it.nextBillAt <= q.items.$elemMatch.nextBillAt.$lte && !it.renewed),
    ),
});
Invoice.findOne = () => ({ sort: () => ({ select: () => ({ lean: async () => null }) }) });
Invoice.updateOne = async (q, update) => {
  const inv = store.get(String(q._id));
  const filter = (update.$set && Object.keys(update.$set)[0]) || "";
  let n = 0;
  const now = q.items?.$elemMatch?.nextBillAt?.$lte;
  for (const it of inv.items) {
    if (filter === "items.$[d].renewed" && update.$set[filter] === true && it.nextBillAt && it.nextBillAt <= now && !it.renewed) {
      it.renewed = true;
      n += 1;
    }
  }
  return { modifiedCount: n };
};
let seq = 0;
Counter.findOneAndUpdate = async () => ({ seq: ++seq });
const created = [];
Invoice.create = async (data) => {
  const doc = new Invoice(data);
  await doc.validate();
  store.set(String(doc._id), doc);
  created.push(doc);
  return doc;
};

const { runRecurringInvoices } = require("./recurringInvoices");
const invoices = require("../controllers/invoiceController");

const day = (s) => new Date(`${s}T00:00:00.000Z`);

(async () => {
  // ---- the model keeps the schedule ----
  const first = new Invoice({
    number: "INV-2026-0001",
    client: new mongoose.Types.ObjectId(),
    billedBy: new mongoose.Types.ObjectId(),
    issueDate: day("2026-12-10"),
    dueDate: day("2026-12-17"),
    taxRate: 18,
    status: "sent",
    items: [
      { description: "Meta & Google Ads", quantity: 1, rate: 20000, billing: "monthly", periods: 3 },
      { description: "Website", quantity: 1, rate: 122000 },
      { description: "Landing pages", quantity: 1, rate: 5000, billing: "yearly", periods: 2 },
      { description: "One month only", quantity: 1, rate: 100, billing: "monthly", periods: 1 },
    ],
  });
  await first.validate();
  const [ads, site, pages, once] = first.items;
  assert.strictEqual(ads.nextBillAt.toISOString(), day("2027-01-10").toISOString());
  assert.strictEqual(site.nextBillAt, null, "one-time never repeats");
  assert.strictEqual(site.billing, "one-time");
  assert.strictEqual(pages.nextBillAt.toISOString(), day("2027-12-10").toISOString());
  assert.strictEqual(once.nextBillAt, null, "a 1-period item is done after this invoice");
  store.set(String(first._id), first);

  // month-end dates stay in the month
  assert.strictEqual(nextPeriod(day("2026-01-31"), "monthly").toISOString(), day("2026-02-28").toISOString());

  // ---- nothing before the date ----
  assert.deepStrictEqual(await runRecurringInvoices(day("2027-01-09")), []);

  // ---- period 2 of the ads, on 10 Jan ----
  let made = await runRecurringInvoices(day("2027-01-10"));
  assert.strictEqual(made.length, 1);
  const second = made[0];
  assert.strictEqual(second.items.length, 1, "only the monthly item is due");
  assert.deepStrictEqual(
    [second.items[0].description, second.items[0].period, second.items[0].periods, second.items[0].rate],
    ["Meta & Google Ads", 2, 3, 20000],
  );
  assert.strictEqual(second.issueDate.toISOString(), day("2027-01-10").toISOString());
  assert.strictEqual(second.dueDate.toISOString(), day("2027-01-17").toISOString(), "same 7 days to pay");
  assert.strictEqual(second.taxRate, 18);
  assert.strictEqual(second.total, 23600);
  assert.strictEqual(String(second.client), String(first.client));
  assert.ok(second.number.startsWith("INV-2027-"));
  assert.strictEqual(second.items[0].nextBillAt.toISOString(), day("2027-02-10").toISOString(), "carries the baton");
  assert.strictEqual(first.items[0].renewed, true, "the first invoice won't bill January again");

  // running again the same day makes nothing more
  assert.deepStrictEqual(await runRecurringInvoices(day("2027-01-10")), []);

  // ---- period 3 is the last ----
  made = await runRecurringInvoices(day("2027-02-10"));
  assert.strictEqual(made.length, 1);
  assert.strictEqual(made[0].items[0].period, 3);
  assert.strictEqual(made[0].items[0].nextBillAt, null, "3 of 3: no more");
  assert.deepStrictEqual(await runRecurringInvoices(day("2027-06-10")), []);

  // ---- yearly item, a year on; cancelled and draft invoices never bill ----
  made = await runRecurringInvoices(day("2027-12-10"));
  assert.deepStrictEqual(made.map((i) => [i.items[0].description, i.items[0].period]), [["Landing pages", 2]]);

  const draft = new Invoice({
    number: "INV-2026-0099",
    client: first.client,
    issueDate: day("2026-12-10"),
    dueDate: day("2026-12-17"),
    status: "draft",
    items: [{ description: "SMM", quantity: 1, rate: 30000, billing: "monthly", periods: 12 }],
  });
  await draft.validate();
  store.set(String(draft._id), draft);
  assert.deepStrictEqual(await runRecurringInvoices(day("2027-01-10")), [], "drafts wait");

  // ---- editing keeps which period an item is, and stopping ends it ----
  const kept = invoices._internals?.sanitizeItems;
  if (kept) {
    const items = kept(
      [{ description: "Meta & Google Ads", quantity: 1, rate: 22000, billing: "monthly", periods: 6 }],
      second.items,
    );
    assert.deepStrictEqual([items[0].period, items[0].renewed, items[0].periods], [2, true, 6]);
  }

  console.log("recurring invoices: all checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

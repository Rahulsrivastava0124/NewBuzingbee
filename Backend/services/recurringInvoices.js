// Repeat billing: when a monthly or yearly line item reaches its next period
// (items.nextBillAt), make that period's invoice for the same client, then mark the
// item renewed so it is billed once. The new invoice carries the baton: its item's
// own nextBillAt points at the period after, until the duration runs out.
// Runs every minute from index.js; catches up one period per run after downtime.
const Invoice = require("../models/Invoice");
const { issueNumber } = require("../controllers/invoiceController");

const DAY_MS = 24 * 60 * 60 * 1000;

const renewInvoice = async (invoice, now) => {
  const due = invoice.items.filter((item) => item.nextBillAt && item.nextBillAt <= now && !item.renewed);
  if (!due.length) return null;

  // Claim the due items first, so two runs never bill the same period twice
  const claimed = await Invoice.updateOne(
    { _id: invoice._id, items: { $elemMatch: { nextBillAt: { $lte: now }, renewed: false } } },
    { $set: { "items.$[d].renewed": true } },
    { arrayFilters: [{ "d.nextBillAt": { $lte: now }, "d.renewed": false }] },
  );
  if (!claimed.modifiedCount) return null;

  // Same terms as the invoice it follows: the period starts on the item's date and
  // gets as many days to pay as that invoice gave.
  const issued = new Date(Math.min(...due.map((item) => item.nextBillAt.getTime())));
  const payDays = Math.max(Math.round((invoice.dueDate - invoice.issueDate) / DAY_MS), 0);
  try {
    return await Invoice.create({
      number: await issueNumber(issued),
      client: invoice.client,
      billedBy: invoice.billedBy,
      issueDate: issued,
      dueDate: new Date(issued.getTime() + payDays * DAY_MS),
      items: due.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        billing: item.billing,
        periods: item.periods,
        period: item.period + 1,
      })),
      taxRate: invoice.taxRate,
      notes: invoice.notes,
      terms: invoice.terms,
      status: "sent",
    });
  } catch (error) {
    // Hand the items back so the next run tries again
    await Invoice.updateOne(
      { _id: invoice._id },
      { $set: { "items.$[d].renewed": false } },
      { arrayFilters: [{ "d.nextBillAt": { $in: due.map((item) => item.nextBillAt) } }] },
    );
    throw error;
  }
};

let running = false;

const runRecurringInvoices = async (now = new Date()) => {
  if (running) return [];
  running = true;
  try {
    // Drafts wait until they are sent; cancelled invoices never bill again
    const invoices = await Invoice.find({
      status: { $nin: ["draft", "cancelled"] },
      items: { $elemMatch: { nextBillAt: { $lte: now }, renewed: false } },
    }).limit(50);
    const made = [];
    for (const invoice of invoices) {
      try {
        const next = await renewInvoice(invoice, now);
        if (next) made.push(next);
      } catch (error) {
        console.error(`[recurring] ${invoice.number}: next invoice failed:`, error.message);
      }
    }
    if (made.length) console.info(`[recurring] made ${made.map((i) => i.number).join(", ")}`);
    return made;
  } finally {
    running = false;
  }
};

module.exports = { runRecurringInvoices, renewInvoice };

// WhatsApp payment reminders for unpaid invoices, sent from 10:30 India time.
// Company clients only: a personal client pays the admin who manages them, so that admin
// reminds them by hand (invoice page > "Open in my WhatsApp").
// At most 3 per invoice: 3 days before the due date, then 1 and 3 days after it
// (never two within 2 days, e.g. for an invoice raised late).
// Called every minute by the scheduler in index.js; does real work once a day.
const Client = require("../models/Client");
const Invoice = require("../models/Invoice");
const { widFor, normalizeIndianMobile, sendWhatsAppTemplate } = require("../utils/whatsappOtp");
const { rupees, dayMonthYear } = require("../utils/invoiceText");

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+5:30, no DST
const RUN_AT_MIN = 10 * 60 + 30; // 10:30 am
const SCHEDULE = [-3, 1, 3]; // days from the due date for reminder 1, 2, 3
const MIN_GAP_DAYS = 2;
const BATCH = 200;

// India-local day number (days since 1970-01-01 in India)
const istDay = (d) => Math.floor((new Date(d).getTime() + IST_OFFSET_MS) / DAY_MS);
const istMinutes = (now) => Math.floor(((now.getTime() + IST_OFFSET_MS) % DAY_MS) / 60000);

// Is reminder number `sent + 1` due today for this invoice?
const reminderDue = (invoice, today) => {
  const sent = invoice.remindersSent || 0;
  if (sent >= SCHEDULE.length) return false;
  if (today - istDay(invoice.dueDate) < SCHEDULE[sent]) return false;
  return !invoice.lastReminderAt || today - istDay(invoice.lastReminderAt) >= MIN_GAP_DAYS;
};

let ranOn = -1;

const runOverdueReminders = async (now = new Date()) => {
  const wid = widFor("overdue");
  if (!wid || !process.env.AUTHKEY_API_KEY) return { skipped: "not set up" };
  const today = istDay(now);
  if (istMinutes(now) < RUN_AT_MIN || ranOn === today) return { skipped: "not due" };
  ranOn = today;

  const personal = await Client.distinct("_id", { personal: true });
  // due within the next 3 days or already past it; the schedule decides the rest
  const dueBefore = new Date((today + 1 - SCHEDULE[0]) * DAY_MS - IST_OFFSET_MS);
  const candidates = await Invoice.find({
    status: { $nin: ["draft", "cancelled", "paid"] },
    dueDate: { $lt: dueBefore },
    client: { $nin: personal },
    remindersSent: { $not: { $gte: SCHEDULE.length } },
    $expr: { $gt: ["$total", "$amountPaid"] },
  })
    .populate("client", "name company phone personal")
    .limit(BATCH);

  let sent = 0;
  const due = candidates.filter((invoice) => reminderDue(invoice, today));
  for (const invoice of due) {
    const phone = normalizeIndianMobile(invoice.client?.phone || "");
    if (!phone || invoice.client.personal) continue;
    // claim it first, so a second server (or a slow run) never sends it twice
    const claimed = await Invoice.updateOne(
      { _id: invoice._id, lastReminderAt: invoice.lastReminderAt ?? null },
      { $set: { lastReminderAt: now, remindersSent: (invoice.remindersSent || 0) + 1 } },
    );
    if (claimed.modifiedCount !== 1) continue;
    try {
      await sendWhatsAppTemplate(phone, wid, [
        invoice.client.name || invoice.client.company || "there",
        invoice.number,
        rupees(Math.round((invoice.total - invoice.amountPaid) * 100) / 100),
        dayMonthYear(invoice.dueDate),
      ]);
      sent += 1;
    } catch (error) {
      console.error(`[reminder] ${invoice.number} not sent:`, error.providerMessage || error.message);
    }
  }
  if (due.length) console.info(`[reminder] ${sent} of ${due.length} payment reminder(s) sent`);
  return { sent, due: due.length };
};

module.exports = {
  runOverdueReminders,
  _internals: { reminderDue, istDay, SCHEDULE, reset: () => (ranOn = -1) },
};

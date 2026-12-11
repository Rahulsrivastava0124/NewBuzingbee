// How often a line item is billed. "one-time" items are billed once; monthly and
// yearly items get a new invoice each period until their duration runs out.
const BILLING = ["one-time", "monthly", "yearly"];

// The same day of the next month or year; the 31st becomes the month's last day.
const nextPeriod = (date, billing) => {
  const d = new Date(date);
  const day = d.getUTCDate();
  const months = billing === "yearly" ? 12 : 1;
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1, d.getUTCHours(), d.getUTCMinutes()));
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
};

module.exports = { BILLING, nextPeriod };

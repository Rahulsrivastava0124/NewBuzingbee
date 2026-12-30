// CRM prices (decided 30 December 2026; docs/crm-product-plan.md, part 2). GST is extra.
// A company keeps the price it bought at (Company.perMonth), whatever changes here.
const GST_PCT = 18;
const GRACE_DAYS = 7; // a paid plan keeps working this long after it ends
const TRIAL_DAYS = { min: 7, max: 30 };
const START = {
  name: "Start",
  telecallers: 5,
  officeLogins: 3, // the owner and 2 more
  terms: [
    { months: 1, perMonth: 2000 },
    { months: 3, perMonth: 1800 },
    { months: 6, perMonth: 1500 },
    { months: 12, perMonth: 1500 },
  ],
  extraTelecaller: 500, // each, per month
};
const ONE_TIME = {
  telecallerSetup: { label: "Telecaller setup", price: 1800 },
  whatsappSetup: { label: "WhatsApp setup", price: 1800 },
  template: { label: "WhatsApp template", price: 2000 },
};
const MAX_EXTRA = 200;

const whole = (v, max) => {
  const n = Number(v || 0);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
};

// The bill for a purchase: { lines, subtotal, gst, total, perMonth, months, telecallers } or { error }.
// months 0 = no plan time: one-time work, or extra telecallers for the `monthsLeft` of a
// plan already running.
const quote = ({ months, extraTelecallers, telecallerSetup, whatsappSetup, templates } = {}, { monthsLeft = 0 } = {}) => {
  const term = START.terms.find((t) => t.months === Number(months));
  if (Number(months || 0) !== 0 && !term) return { error: "Choose 1, 3, 6 or 12 months" };
  const extra = whole(extraTelecallers, MAX_EXTRA);
  const count = whole(templates, 100);
  if (extra === null) return { error: "Enter how many extra telecallers" };
  if (count === null) return { error: "Enter how many WhatsApp templates" };

  const lines = [];
  const add = (label, amount) => lines.push({ label, amount });
  const time = (n) => `${n} month${n > 1 ? "s" : ""}`;
  if (term) add(`${START.name} plan, ${time(term.months)}`, term.perMonth * term.months);
  if (extra) {
    const span = term?.months || monthsLeft;
    if (!span) return { error: "Extra telecallers need a running plan. Choose the months too." };
    add(`${extra} extra telecaller${extra > 1 ? "s" : ""}, ${time(span)}`, START.extraTelecaller * extra * span);
  }
  if (telecallerSetup) add(ONE_TIME.telecallerSetup.label, ONE_TIME.telecallerSetup.price);
  if (whatsappSetup) add(ONE_TIME.whatsappSetup.label, ONE_TIME.whatsappSetup.price);
  if (count) add(`${count} ${ONE_TIME.template.label}${count > 1 ? "s" : ""}`, ONE_TIME.template.price * count);

  if (!lines.length) return { error: "Choose what they are buying" };

  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  const gst = Math.round((subtotal * GST_PCT) / 100);
  return {
    lines,
    subtotal,
    gst,
    total: subtotal + gst,
    months: term?.months || 0,
    perMonth: term?.perMonth || 0,
    extra,
  };
};

module.exports = { GST_PCT, GRACE_DAYS, TRIAL_DAYS, START, ONE_TIME, quote };

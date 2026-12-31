// CRM prices (decided 30 December 2026; docs/crm-product-plan.md, part 2). GST is extra.
// A company keeps the price it bought at (Company.perMonth), whatever changes here.
const GST_PCT = 18;
const GRACE_DAYS = 7; // a paid plan keeps working this long after it ends
const TRIAL_DAYS = { min: 7, max: 30 };
// 1, 3, 6 and 12 months: the price of one month each
const terms = (...prices) => [1, 3, 6, 12].map((months, i) => ({ months, perMonth: prices[i] }));
// Smallest first (Boost Up and Grow: 31 December 2026). officeLogins: the owner is one of them
const PLANS = {
  start: { name: "Startup", telecallers: 5, officeLogins: 3, terms: terms(2000, 1800, 1500, 1500) },
  boost: { name: "Boost Up", telecallers: 10, officeLogins: 5, terms: terms(3000, 2700, 2250, 2250) },
  grow: { name: "Grow", telecallers: 20, officeLogins: 10, terms: terms(6000, 5400, 4500, 4500) },
};
const KEYS = Object.keys(PLANS);
const isPlan = (key) => typeof key === "string" && Object.hasOwn(PLANS, key);
const EXTRA_TELECALLER = 500; // each, per month, on every plan
// What is in them. from: the smallest plan that has it; the server closes it to the ones below
// (hasFeature). soon: can't be sold yet, and shown as such. The three here are built, and wait for
// BuzingBee's own setup at Meta: take `soon` off once a client's number has really been joined
const FEATURES = [
  { label: "Leads and pipeline", from: "start" },
  { label: "Telecaller web login", from: "start" },
  { label: "Phone app with call recording", from: "start" },
  { label: "Leave and salary", from: "start" },
  { label: "Reports, roles and permissions", from: "start" },
  { label: "WhatsApp Web messages", from: "start" },
  { label: "Own WhatsApp number", from: "start", soon: true },
  { label: "Automation", from: "boost", soon: true },
  { label: "Campaigns", from: "grow", soon: true },
];
const featuresOf = (key) => FEATURES.map(({ label, from, soon = false }) => ({ label, soon, included: KEYS.indexOf(key) >= KEYS.indexOf(from) }));

// A trial has what the smallest plan has
const hasFeature = (plan, label) => featuresOf(isPlan(plan) ? plan : KEYS[0]).some((f) => f.label === label && f.included);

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

const DAY_MS = 86400000;
// Going from the plan they have to `key`, before what it costs: { from: when it starts, credit } or
// { error }. The same plan, or one after theirs is over, follows on. A bigger one starts today, and
// what they paid for the days left comes off its bill. A smaller one waits until theirs ends.
// ponytail: the days left are priced at the last purchase's monthly price; add up the bills if stacked renewals at different prices matter
const move = (c, key, ended, now = new Date()) => {
  const running = c.plan !== "trial" && c.endsAt > now;
  if (!running || key === c.plan) return { from: ended || !c.endsAt ? now : c.endsAt, credit: null };
  if (KEYS.indexOf(key) < KEYS.indexOf(c.plan)) return { error: `${PLANS[key].name} can start once the ${PLANS[c.plan].name} plan ends`, waits: true };
  const extra = Math.max(0, (c.telecallers ?? 0) - PLANS[c.plan].telecallers);
  const amount = Math.round(((c.perMonth + extra * EXTRA_TELECALLER) * (c.endsAt - now)) / (30.44 * DAY_MS));
  return { from: now, credit: { label: `Days left of the ${PLANS[c.plan].name} plan`, amount } };
};

// The bill for a purchase: { lines, subtotal, gst, total, perMonth, months, telecallers } or { error }.
// months 0 = no plan time: one-time work, or extra telecallers for the `monthsLeft` of a
// plan already running. credit: from move, taken off.
const quote = ({ plan = "start", months, extraTelecallers, telecallerSetup, whatsappSetup, templates } = {}, { monthsLeft = 0, credit = null } = {}) => {
  if (Number(months || 0) !== 0 && !isPlan(plan)) return { error: "Choose a plan" };
  const term = Number(months || 0) !== 0 && PLANS[plan].terms.find((t) => t.months === Number(months));
  if (Number(months || 0) !== 0 && !term) return { error: "Choose 1, 3, 6 or 12 months" };
  const extra = whole(extraTelecallers, MAX_EXTRA);
  const count = whole(templates, 100);
  if (extra === null) return { error: "Enter how many extra telecallers" };
  if (count === null) return { error: "Enter how many WhatsApp templates" };

  const lines = [];
  const add = (label, amount) => lines.push({ label, amount });
  const time = (n) => `${n} month${n > 1 ? "s" : ""}`;
  if (term) add(`${PLANS[plan].name} plan, ${time(term.months)}`, term.perMonth * term.months);
  if (extra) {
    const span = term?.months || monthsLeft;
    if (!span) return { error: "Extra telecallers need a running plan. Choose the months too." };
    add(`${extra} extra telecaller${extra > 1 ? "s" : ""}, ${time(span)}`, EXTRA_TELECALLER * extra * span);
  }
  if (telecallerSetup) add(ONE_TIME.telecallerSetup.label, ONE_TIME.telecallerSetup.price);
  if (whatsappSetup) add(ONE_TIME.whatsappSetup.label, ONE_TIME.whatsappSetup.price);
  if (count) add(`${count} ${ONE_TIME.template.label}${count > 1 ? "s" : ""}`, ONE_TIME.template.price * count);

  if (!lines.length) return { error: "Choose what they are buying" };

  let subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  if (term && credit?.amount) {
    if (credit.amount > subtotal) return { error: `The days left of the running plan are worth ₹${credit.amount.toLocaleString("en-IN")}, more than this costs. Choose more months` };
    add(credit.label, -credit.amount);
    subtotal -= credit.amount;
  }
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

// A bill's line as an invoice prints it, with how many and the price of one: the plan by the month,
// the rest by the number its label starts with. Bills made before 31 December 2026 say "Start plan"
const PLAN_LINE = new RegExp(`^(Start|${KEYS.map((k) => PLANS[k].name).join("|")}) plan, `);
const priced = ({ label, amount }, months) => {
  const plan = PLAN_LINE.test(label);
  const qty = (plan ? months : Number(/^(\d+) /.exec(label)?.[1])) || 1;
  return { label, amount, plan, qty, rate: amount / qty };
};

module.exports = { priced, GST_PCT, GRACE_DAYS, TRIAL_DAYS, PLANS, isPlan, EXTRA_TELECALLER, featuresOf, hasFeature, ONE_TIME, move, quote };

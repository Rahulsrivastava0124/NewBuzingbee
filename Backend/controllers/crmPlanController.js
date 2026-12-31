// The CRM, the owner's Plan & billing page: their plan, its prices, and their own invoices.
// The signed-in company's only: CompanyBill is not separated by utils/tenant.js, so every
// query here names the company itself.
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const CompanyBill = require("../models/CompanyBill");
const Settings = require("../models/Settings");
const { priced, quote, PLANS, EXTRA_TELECALLER, featuresOf } = require("../services/crmPlans");
const { ok, bad, fail } = require("../utils/respond");
const { GSTIN_RE, readText } = require("../utils/validate");
const { HOME_ID, inCompany } = require("../utils/tenant");
const { officePeople } = require("./crmTeamController");
const { addMonths, moveOf } = require("./companyController")._internals;

// What of BuzingBee's own details an invoice carries
const SELLER = [
  "name", "legalName", "email", "phone", "website", "address", "city", "state", "postalCode", "gstin",
  "bankAccountName", "bankName", "bankAccountNumber", "bankIfsc", "upiId",
];
const pick = (from, fields) => Object.fromEntries(fields.map((f) => [f, from?.[f] || ""]));

const billingOf = (c) => ({
  name: c.billing?.name || c.name,
  gstin: c.billing?.gstin || "",
  address: c.billing?.address || "",
  state: c.billing?.state || "",
});
// Without who at BuzingBee made it or marked it paid
const invoiceView = (b) => ({
  id: String(b._id),
  number: b.number,
  date: b.createdAt,
  from: b.from,
  until: b.until,
  lines: b.lines.map((l) => priced(l, b.months)),
  subtotal: b.subtotal,
  gst: b.gst,
  total: b.total,
  months: b.months,
  paidOn: b.paidOn,
  method: b.method,
  reference: b.reference,
});

// A bill from before it said which months it is for: known only where the plan still runs from that day
const withMonths = (b, c) => {
  if (b.from || !b.months || !c.endsAt) return b;
  const until = addMonths(b.createdAt, b.months);
  return Math.abs(until - c.endsAt) < 60000 ? { ...b, from: b.createdAt, until } : b;
};

// Every plan as this company could take it today, with room for the telecallers they have: what each
// length costs, the bill it would be (the days left of a smaller plan taken off) and until when it
// lasts. A plan or length they can't take yet says why in `error`
const plansFor = (c, used, now = new Date()) =>
  Promise.all(
    Object.entries(PLANS).map(async ([key, p]) => {
      const extraTelecallers = Math.max(0, (key === c.plan ? (c.telecallers ?? 0) : used) - p.telecallers);
      const step = await moveOf(c, key, now);
      const cost = (months) => quote({ plan: key, months, extraTelecallers });
      return {
        key,
        name: p.name,
        telecallers: p.telecallers + extraTelecallers,
        officeLogins: p.officeLogins,
        features: featuresOf(key),
        terms: p.terms.map(({ months, perMonth }) => {
          const { subtotal, total } = cost(months);
          const bill = step.error ? step : quote({ plan: key, months, extraTelecallers }, { credit: step.credit });
          return {
            months,
            perMonth,
            subtotal,
            total,
            saves: cost(1).subtotal * months - subtotal,
            ...(bill.error ? { error: bill.error } : { bill: { lines: bill.lines, subtotal: bill.subtotal, gst: bill.gst, total: bill.total }, until: addMonths(step.from, months) }),
          };
        }),
      };
    }),
  );

// GET /crm/company
const getMyCompany = async (req, res) => {
  try {
    await CompanyBill.giveNumbers();
    const [c, bills, home, telecallers, people] = await Promise.all([
      Company.findById(req.admin.companyId).lean(),
      CompanyBill.find({ company: req.admin.companyId }).sort({ createdAt: -1 }).lean(),
      inCompany(HOME_ID, () => Settings.findOne({ key: "main" }).select("company").lean()), // BuzingBee's: the seller
      Admin.countDocuments({ "telecaller.enabled": true }),
      officePeople(),
    ]);
    const own = PLANS[c.plan]; // none on a free trial
    return ok(res, {
      company: {
        name: c.name,
        state: req.admin.companyState,
        plan: c.plan,
        planName: own?.name || "",
        features: featuresOf(own ? c.plan : "start"),
        months: c.months,
        perMonth: c.perMonth,
        startsAt: c.startsAt,
        endsAt: c.endsAt,
        telecallers: { used: telecallers, max: c.telecallers },
        office: { used: people.length, max: c.officeLogins },
        billing: billingOf(c),
        contact: { phone: c.contact?.phone || "", email: c.contact?.email || "" },
      },
      plans: await plansFor(c, telecallers),
      extra: { count: own ? Math.max(0, (c.telecallers ?? 0) - own.telecallers) : 0, price: EXTRA_TELECALLER },
      invoices: bills.map((b) => invoiceView(withMonths(b, c))),
      seller: pick(home?.company, SELLER),
    });
  } catch (error) {
    return fail(res, "Failed to load your plan", error);
  }
};

// PUT /crm/company/billing { name, gstin, address, state } — who their invoices are made out to
const saveBilling = async (req, res) => {
  try {
    const billing = {};
    for (const [field, label, max] of [["name", "Business name", 120], ["gstin", "GSTIN", 15], ["address", "Address", 300], ["state", "State", 60]]) {
      const { value, error } = readText(req.body, field, { label, max, required: field === "name" });
      if (error) return bad(res, error, { [field]: error });
      billing[field] = value;
    }
    billing.gstin = billing.gstin.toUpperCase();
    if (billing.gstin && !GSTIN_RE.test(billing.gstin)) {
      const error = "GSTIN should be 15 characters, like 22AAAAA0000A1Z5";
      return bad(res, error, { gstin: error });
    }
    if (billing.gstin && !billing.state) return bad(res, "Choose the state", { state: "Choose the state" });
    await Company.updateOne({ _id: req.admin.companyId }, { $set: { billing } });
    return ok(res, { billing });
  } catch (error) {
    return fail(res, "Failed to save the billing details", error);
  }
};

module.exports = { getMyCompany, saveBilling };

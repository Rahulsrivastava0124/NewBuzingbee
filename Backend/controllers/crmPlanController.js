// admin.crm, the owner's Plan & billing page: their plan, its prices, and their own invoices.
// The signed-in company's only: CompanyBill is not separated by utils/tenant.js, so every
// query here names the company itself.
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const CompanyBill = require("../models/CompanyBill");
const Settings = require("../models/Settings");
const { quote, START } = require("../services/crmPlans");
const { ok, bad, fail } = require("../utils/respond");
const { GSTIN_RE, readText } = require("../utils/validate");
const { officePeople } = require("./crmTeamController");
const { addMonths } = require("./companyController")._internals;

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
  lines: b.lines,
  subtotal: b.subtotal,
  gst: b.gst,
  total: b.total,
  months: b.months,
  paidOn: b.paidOn,
  method: b.method,
  reference: b.reference,
});

// What each length costs this company today, with the telecallers they have, and until when it lasts
const termsFor = (c, state, extraTelecallers, now = new Date()) => {
  const from = state === "ended" || !c.endsAt ? now : c.endsAt; // as a renewal is made (companyController purchase)
  const monthly = quote({ months: 1, extraTelecallers }).subtotal;
  return START.terms.map(({ months, perMonth }) => {
    const { lines, subtotal, gst, total } = quote({ months, extraTelecallers });
    return { months, perMonth, lines, subtotal, gst, total, saves: monthly * months - subtotal, until: addMonths(from, months) };
  });
};

// GET /crm/company
const getMyCompany = async (req, res) => {
  try {
    await CompanyBill.giveNumbers();
    const [c, bills, home, telecallers, people] = await Promise.all([
      Company.findById(req.admin.companyId).lean(),
      CompanyBill.find({ company: req.admin.companyId }).sort({ createdAt: -1 }).lean(),
      Settings.findOne({ key: "main" }).select("company").lean(), // BuzingBee's: the seller
      Admin.countDocuments({ "telecaller.enabled": true }),
      officePeople(),
    ]);
    const extra = c.plan === "start" ? Math.max(0, (c.telecallers ?? 0) - START.telecallers) : 0;
    return ok(res, {
      company: {
        name: c.name,
        state: req.admin.companyState,
        plan: c.plan,
        months: c.months,
        perMonth: c.perMonth,
        startsAt: c.startsAt,
        endsAt: c.endsAt,
        telecallers: { used: telecallers, max: c.telecallers },
        office: { used: people.length, max: c.officeLogins },
        billing: billingOf(c),
      },
      terms: termsFor(c, req.admin.companyState, extra),
      extra: { count: extra, price: START.extraTelecaller },
      invoices: bills.map(invoiceView),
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

// The companies using the CRM, in BuzingBee's own panel. BuzingBee's back office is not one of them
// and never counts here. Nothing here returns a company's leads, calls or people's numbers: only
// counts, dates and which phones run the app (phonesOf).
const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const CallRecord = require("../models/CallRecord");
const Company = require("../models/Company");
const CompanyBill = require("../models/CompanyBill");
const Device = require("../models/Device");
const Lead = require("../models/Lead");
const Role = require("../models/Role");
const Settings = require("../models/Settings");
const { forgetEveryone } = require("../middleware/authMiddleware");
const { uploadLogoAndGetUrl } = require("../services/storageService");
const { fillDemo, clearDemo } = require("../services/demoData");
const { quote, move, PLANS, isPlan, EXTRA_TELECALLER, ONE_TIME, GST_PCT, TRIAL_DAYS, GRACE_DAYS } = require("../services/crmPlans");
const { IST_TZ, dayRange } = require("../utils/days");
const { ok, created, bad, notFound, fail } = require("../utils/respond");
const { EMAIL_RE } = require("../utils/validate");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");
const { HOME_ID, isHomeId, inCompany, acrossCompanies, inEither, companyKey } = require("../utils/tenant");
const { setUpHome } = require("../utils/setUpHome");
const { portalUrl } = require("./adminController");
const { deviceStatus } = require("./mobileController")._internals;

const DAY_MS = 86400000;
const isClientId = (id) => mongoose.isValidObjectId(id) && !isHomeId(id);
const text = (v) => String(v ?? "").trim();
// Same date `n` months on; 31 January + 1 month is 28 February, not 3 March
const addMonths = (date, n) => {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d;
};
const monthsLeft = (c, now = new Date()) =>
  c.plan !== "trial" && c.endsAt > now ? Math.max(1, Math.round((c.endsAt - now) / (30.44 * DAY_MS))) : 0;

// The price list, as the forms here use it
const priceList = () => ({
  list: Object.entries(PLANS).map(([key, p]) => ({ key, ...p })),
  extraTelecaller: EXTRA_TELECALLER,
  oneTime: ONE_TIME,
  gstPct: GST_PCT,
  trialDays: TRIAL_DAYS,
  graceDays: GRACE_DAYS,
});
// How this company gets from its plan to that one (services/crmPlans.js move). Days that were never
// paid for can't come off a bill
const moveOf = async (c, key, now = new Date()) => {
  const ended = Company.stateOf({ plan: c.plan, endsAt: c.endsAt }, now) === "ended"; // paused or not
  const step = move(c, key, ended, now);
  if (step.credit && (await CompanyBill.exists({ company: c._id, months: { $gt: 0 }, paidOn: null })))
    return { error: "The bill for the running plan isn't paid yet. The plan can change once it is" };
  return step;
};

const CLIENTS = { company: { $nin: [HOME_ID, null] } }; // records of clients, not of BuzingBee's back office

// How much each company uses it (NO_USE below names the numbers), by company id
const usage = () =>
  acrossCompanies(async () => {
    const { from } = dayRange(30);
    const recent = (field, ...also) => ({ $sum: { $cond: [{ $and: [{ $gte: [field, from] }, ...also] }, 1, 0] } });
    const made = { $eq: ["$direction", "outbound"] }; // as the CRM's own analytics count calls
    const [people, phones, leads, calls] = await Promise.all([
      Admin.find(CLIENTS).select(Admin.CRM_FIELDS).lean(),
      Device.aggregate([{ $match: { ...CLIENTS, revokedAt: null } }, { $group: { _id: "$company", n: { $sum: 1 } } }]),
      Lead.aggregate([{ $match: CLIENTS }, { $group: { _id: "$company", n: { $sum: 1 }, last: { $max: "$createdAt" }, recent: recent("$createdAt") } }]),
      CallRecord.aggregate([{ $match: CLIENTS }, { $group: { _id: "$company", last: { $max: "$startedAt" }, recent: recent("$startedAt", made) } }]),
    ]);
    const out = {};
    const of = (id) => (out[String(id)] ||= { ...NO_USE });
    for (const p of people) {
      if (p.telecaller?.enabled) of(p.company).telecallers += 1;
      else if (Admin.canUseCrm(p)) of(p.company).office += 1;
    }
    for (const p of phones) of(p._id).phones = p.n;
    for (const l of leads) Object.assign(of(l._id), { leads: l.n, leads30: l.recent, lastLeadAt: l.last });
    for (const c of calls) Object.assign(of(c._id), { calls30: c.recent, lastCallAt: c.last });
    return out;
  });

// leads30 and calls30: added and made in the last 30 days
const NO_USE = { telecallers: 0, phones: 0, office: 0, leads: 0, leads30: 0, calls30: 0, lastLeadAt: null, lastCallAt: null };
const view = (c, use = NO_USE, bills = []) => ({
  id: String(c._id),
  name: c.name,
  own: c.own === true,
  demo: c.demo === true,
  contact: c.contact,
  plan: c.plan,
  planName: PLANS[c.plan]?.name || "",
  extra: PLANS[c.plan] ? Math.max(0, (c.telecallers ?? 0) - PLANS[c.plan].telecallers) : 0, // telecallers over the plan's own
  state: Company.stateOf(c),
  months: c.months,
  perMonth: c.perMonth,
  startsAt: c.startsAt,
  endsAt: c.endsAt,
  limits: { telecallers: c.telecallers, office: c.officeLogins },
  usage: use,
  unpaid: bills.filter((b) => !b.paidOn).reduce((sum, b) => sum + b.total, 0),
  createdAt: c.createdAt,
});
const billView = (b) => ({
  id: String(b._id),
  number: b.number,
  company: String(b.company),
  lines: b.lines,
  subtotal: b.subtotal,
  gst: b.gst,
  total: b.total,
  months: b.months,
  paidOn: b.paidOn,
  method: b.method,
  reference: b.reference,
  byName: b.byName,
  createdAt: b.createdAt,
});
const signInUrl = () => portalUrl("crm");

// GET /companies — everything the list and the home page show, and the price list
const listCompanies = async (_req, res) => {
  try {
    await CompanyBill.giveNumbers();
    const [companies, bills, use] = await Promise.all([
      Company.find({ _id: { $ne: HOME_ID } }).sort({ createdAt: -1 }).lean(),
      CompanyBill.find().sort({ createdAt: -1 }).lean(),
      usage(),
    ]);
    return ok(res, {
      companies: companies.map((c) =>
        view(c, use[String(c._id)], bills.filter((b) => String(b.company) === String(c._id))),
      ),
      bills: bills.map(billView),
      plans: priceList(),
      signInUrl: signInUrl(),
    });
  } catch (error) {
    return fail(res, "Failed to load the clients", error);
  }
};

// GET /companies/use?days=7|30|84&company= — calls made and new leads for each day, and in all
// for the same stretch before: of every client together, or of one
const getUse = async (req, res) => {
  try {
    const { company } = req.query;
    if (company && !isClientId(company)) return notFound(res, "Client");
    const range = dayRange(req.query.days);
    const perDay = (Model, field, match, more) =>
      Model.aggregate([
        { $match: { ...(!company && CLIENTS), ...match, [field]: { $gte: range.before.from } } },
        {
          $group: {
            _id: { day: { $dateToString: { format: "%Y-%m-%d", date: `$${field}`, timezone: IST_TZ } }, period: range.periodIn(`$${field}`) },
            n: { $sum: 1 },
            ...more,
          },
        },
      ]);
    const read = () =>
      Promise.all([
        perDay(Lead, "createdAt"),
        perDay(CallRecord, "startedAt", { direction: "outbound" }, { answered: { $sum: { $cond: [{ $gt: ["$durationSec", 0] }, 1, 0] } } }),
      ]);
    const [leads, calls] = await (company ? inCompany(company, read) : acrossCompanies(read));
    const total = (rows, key, test) => rows.filter((r) => test(r._id)).reduce((sum, r) => sum + r[key], 0);
    const count = (test) => ({ leads: total(leads, "n", test), calls: total(calls, "n", test), answered: total(calls, "answered", test) });
    return ok(res, {
      days: range.days,
      now: count((r) => r.period === "now"),
      before: count((r) => r.period === "before"),
      daily: range.keys.map((date) => ({ date, ...count((r) => r.period === "now" && r.day === date) })),
    });
  } catch (error) {
    return fail(res, "Failed to load how much it is used", error);
  }
};

// The id is checked here for every /:id route
const loadCompany = async (req, res) => {
  const company = isClientId(req.params.id) ? await Company.findById(req.params.id) : null;
  if (!company) notFound(res, "Client");
  return company;
};

// The phones signed in to the app, last active first. Without whose they are (a phone's own name
// says it too), their numbers or where they are: enough to help with a problem.
const phonesOf = async (companyId) => {
  const phones = await inCompany(companyId, () => Device.find({ revokedAt: null }).sort({ lastSeenAt: -1 }).lean());
  return phones.map((d) => ({
    id: String(d._id),
    model: d.model,
    osVersion: d.osVersion,
    appVersion: d.appVersion,
    signedInAt: d.lastLoginAt || d.createdAt,
    activeAt: d.lastHeartbeatAt || d.lastSeenAt,
    ...deviceStatus(d),
  }));
};

// GET /companies/:id
const getCompany = async (req, res) => {
  try {
    const company = await loadCompany(req, res);
    if (!company) return undefined;
    await CompanyBill.giveNumbers();
    const [bills, use, phones] = await Promise.all([
      CompanyBill.find({ company: company._id }).sort({ createdAt: -1 }).lean(),
      usage(),
      phonesOf(company._id),
    ]);
    return ok(res, {
      company: { ...view(company, use[String(company._id)], bills), notes: company.notes, logoUrl: company.logoUrl },
      bills: bills.map(billView),
      phones,
      plans: priceList(),
      signInUrl: signInUrl(),
    });
  } catch (error) {
    return fail(res, "Failed to load the client", error);
  }
};

// POST /companies/quote { companyId?, plan, months, ... } — the bill before it is made
const getQuote = async (req, res) => {
  try {
    const { companyId } = req.body || {};
    const company = mongoose.isValidObjectId(companyId) ? await Company.findById(companyId).lean() : null;
    const step = company && Number(req.body.months) && isPlan(req.body.plan) ? await moveOf(company, req.body.plan) : {};
    if (step.error) return bad(res, step.error);
    const q = quote(req.body, { monthsLeft: company ? monthsLeft(company) : 0, credit: step.credit });
    return q.error ? bad(res, q.error) : ok(res, { quote: q });
  } catch (error) {
    return fail(res, "Failed to work out the bill", error);
  }
};

// A payment as it was entered, checked: { paid: what to write on the bill } or { error }
const paymentOf = (body, req) => {
  const { method, reference, paidOn } = Object(body);
  if (!CompanyBill.METHODS.includes(method)) return { error: "Choose how they paid" };
  const on = paidOn ? new Date(paidOn) : new Date();
  if (Number.isNaN(on.getTime()) || on > new Date(Date.now() + DAY_MS)) return { error: "Choose the day they paid" };
  return { paid: { method, reference: text(reference).slice(0, 100), paidOn: on, paidByName: req.admin.username } };
};

// What a new bill says of its payment: BuzingBee's own company pays in cash, there and then
const paymentFor = (own, body, req) => (own ? paymentOf({ method: "cash" }, req) : body ? paymentOf(body, req) : {});

// from: when the months it pays for start; they last until the plan ends
const saveBill = async (company, q, req, paid, from) => {
  await CompanyBill.create({
    ...paid,
    company: company._id,
    lines: q.lines,
    subtotal: q.subtotal,
    gst: q.gst,
    total: q.total,
    months: q.months,
    ...(q.months && { from, until: company.endsAt }),
    byName: req.admin.username,
  });
  await CompanyBill.giveNumbers();
};

const trialDaysOf = (v) => {
  const days = Number(v);
  return Number.isInteger(days) && days >= TRIAL_DAYS.min && days <= TRIAL_DAYS.max ? days : null;
};

// POST /companies { name, own?, owner: { name, phone, email }, plan, trialDays | months, extras..., paid? }
// own: it is BuzingBee's. paid: { method, reference, paidOn } when the money for the bill is already in
const onboard = async (req, res) => {
  try {
    const b = req.body || {};
    const own = b.own === true;
    const now = new Date();
    const name = text(b.name).slice(0, 80);
    if (!name) return bad(res, "Enter the company name", { name: "Enter the company name" });

    // The owner is always a new account, so BuzingBee's own CRM is apart from its back office too
    const owner = { name: text(b.owner?.name), phone: text(b.owner?.phone), email: text(b.owner?.email).toLowerCase() };
    const fields = {};
    if (!Admin.validName(owner.name)) fields.ownerName = "Enter the owner's name (letters, numbers, spaces)";
    if (!normalizeIndianMobile(owner.phone)) fields.ownerPhone = "Enter a 10-digit mobile number";
    if (!EMAIL_RE.test(owner.email)) fields.ownerEmail = "Enter a valid email address";
    else if (await inEither(() => Admin.exists({ email: owner.email }))) fields.ownerEmail = "This email already has an account";
    if (Object.keys(fields).length) return bad(res, Object.values(fields)[0], fields);

    const company = new Company({
      name,
      own,
      contact: owner,
      plan: b.plan,
      startsAt: now,
      // a free trial is of the smallest plan
      telecallers: (isPlan(b.plan) ? PLANS[b.plan] : PLANS.start).telecallers,
      officeLogins: (isPlan(b.plan) ? PLANS[b.plan] : PLANS.start).officeLogins,
    });
    let bill = null;
    if (b.plan === "trial" && own) return bad(res, "Your own company takes a plan, not a free trial");
    if (b.plan === "trial") {
      const days = trialDaysOf(b.trialDays);
      if (!days) return bad(res, `A free trial is ${TRIAL_DAYS.min} to ${TRIAL_DAYS.max} days`);
      company.endsAt = new Date(now.getTime() + days * DAY_MS);
      // setup work is charged on a trial too; the plan's own months are not
      if (b.telecallerSetup || b.whatsappSetup || Number(b.templates)) {
        bill = quote({ telecallerSetup: b.telecallerSetup, whatsappSetup: b.whatsappSetup, templates: b.templates });
      }
    } else if (isPlan(b.plan)) {
      if (!Number(b.months)) return bad(res, "Choose 1, 3, 6 or 12 months");
      bill = quote(b);
      if (!bill.error) {
        Object.assign(company, {
          months: bill.months,
          perMonth: bill.perMonth,
          telecallers: PLANS[b.plan].telecallers + bill.extra,
          endsAt: addMonths(now, bill.months),
        });
      }
    } else return bad(res, "Choose a free trial or a plan");
    if (bill?.error) return bad(res, bill.error);
    const { paid, error: payError } = bill ? paymentFor(own, b.paid, req) : {};
    if (payError) return bad(res, payError);

    await company.validate(); // before anything is written
    await setUpHome();
    await inCompany(company._id, async () => {
      // The owner's account first: it is the step that can fail (someone else just took the
      // email), and nothing is left behind when it does
      await new Admin({ username: owner.name, email: owner.email, phone: owner.phone, role: "admin", isOwner: true, showBills: false }).save();
      // Their own lists, not BuzingBee's: no "Hunter X", and no BuzingBee services as products
      await Settings.updateOne(
        { key: companyKey("main") },
        {
          $set: {
            "company.name": name,
            "leadOptions.sources": [
              ["website", "Website"], ["facebook", "Facebook"], ["google", "Google"], ["referral", "Referral"], ["other", "Other"],
            ].map(([value, label]) => ({ value, label })),
            "leadOptions.products": [{ value: "other", label: "Other" }],
          },
        },
        { upsert: true },
      );
      for (const role of Role.STARTERS) await new Role(role).save();
    });
    await company.save();
    if (bill) await saveBill(company, bill, req, paid, now);
    forgetEveryone();
    return created(res, { id: String(company._id), signInUrl: signInUrl() });
  } catch (error) {
    if (error?.code === 11000) return bad(res, "This email already has an account");
    return fail(res, "Failed to onboard the client", error);
  }
};

// PATCH /companies/:id { name?, contact?, notes?, paused?, demo? }
const updateCompany = async (req, res) => {
  try {
    const company = await loadCompany(req, res);
    if (!company) return undefined;
    const b = req.body || {};
    if (b.name !== undefined) {
      if (!text(b.name)) return bad(res, "Enter the company name");
      company.name = text(b.name).slice(0, 80);
    }
    if (b.contact !== undefined) {
      for (const f of ["name", "phone", "email"]) if (b.contact?.[f] !== undefined) company.contact[f] = text(b.contact[f]);
    }
    if (b.notes !== undefined) company.notes = text(b.notes).slice(0, 2000);
    if (b.paused !== undefined) company.paused = b.paused === true;
    if (b.demo !== undefined) {
      company.demo = b.demo === true;
      if (!company.demo) await inCompany(company._id, clearDemo);
    }
    await company.save();
    forgetEveryone();
    return ok(res, { id: String(company._id) });
  } catch (error) {
    return fail(res, "Failed to save the client", error);
  }
};

// POST /companies/:id/examples: made-up leads, calls and telecallers, for the demo only. Again: the old
// ones go and new ones come, up to today
const filling = new Set();
const fillExamples = async (req, res) => {
  const { id } = req.params;
  if (filling.has(id)) return bad(res, "It is being filled already");
  filling.add(id);
  try {
    const company = await loadCompany(req, res);
    if (!company) return undefined;
    if (!company.demo) return bad(res, "Only the demo can have example data");
    const made = await inCompany(company._id, () => fillDemo(company));
    forgetEveryone();
    return ok(res, { made });
  } catch (error) {
    return fail(res, "Failed to fill the demo", error);
  } finally {
    filling.delete(id);
  }
};

// POST /companies/:id/logo with a picture, or DELETE: what its people see at the top of the CRM
// POST or DELETE /crm/company/logo: the same by the client's own owner
const setLogo = async (req, res) => {
  try {
    const company = req.params.id ? await loadCompany(req, res) : await Company.findById(req.admin.companyId);
    if (!company) return undefined;
    if (req.method === "POST" && !req.file) return bad(res, "Choose an image to upload");
    company.logoUrl = req.file ? await uploadLogoAndGetUrl(req.file) : "";
    await company.save();
    forgetEveryone();
    return ok(res, { logoUrl: company.logoUrl });
  } catch (error) {
    return error.status === 400 ? bad(res, error.message) : fail(res, "Failed to save the logo", error);
  }
};

// POST /companies/:id/purchase { plan, months, extraTelecallers, telecallerSetup, whatsappSetup, templates, paid? }
// A plan (new, renewed or a bigger one), extra telecallers for the running one, or one-time work.
const purchase = async (req, res) => {
  try {
    const company = await loadCompany(req, res);
    if (!company) return undefined;
    const now = new Date();
    const { plan = PLANS[company.plan] ? company.plan : "start" } = req.body || {};
    // New months follow on from the time they have, and from the week of grace if they used it;
    // a bigger plan starts now
    const step = Number(req.body?.months) && isPlan(plan) ? await moveOf(company, plan, now) : {};
    if (step.error) return bad(res, step.error);
    const q = quote({ ...req.body, plan }, { monthsLeft: monthsLeft(company, now), credit: step.credit });
    if (q.error) return bad(res, q.error);
    const { paid, error: payError } = paymentFor(company.own, req.body.paid, req);
    if (payError) return bad(res, payError);
    if (q.months) {
      Object.assign(company, {
        plan,
        ...(step.credit && { startsAt: now }),
        months: q.months,
        perMonth: q.perMonth,
        telecallers: PLANS[plan].telecallers + q.extra,
        officeLogins: PLANS[plan].officeLogins,
        endsAt: addMonths(step.from, q.months),
      });
      if (paid) company.paused = false; // paid for new months: everyone there can work again
    } else if (q.extra) company.telecallers += q.extra;
    await company.save();
    await saveBill(company, q, req, paid, step.from);
    forgetEveryone();
    return created(res, { id: String(company._id) });
  } catch (error) {
    return fail(res, "Failed to add the plan", error);
  }
};

// POST /companies/:id/trial { days } — a longer free trial, 30 days in all
const extendTrial = async (req, res) => {
  try {
    const company = await loadCompany(req, res);
    if (!company) return undefined;
    if (company.plan !== "trial") return bad(res, "This client isn't on a free trial");
    const days = trialDaysOf(req.body?.days);
    if (!days) return bad(res, `A free trial is ${TRIAL_DAYS.min} to ${TRIAL_DAYS.max} days in all`);
    company.endsAt = new Date(company.startsAt.getTime() + days * DAY_MS);
    await company.save();
    forgetEveryone();
    return ok(res, { id: String(company._id), endsAt: company.endsAt });
  } catch (error) {
    return fail(res, "Failed to change the trial", error);
  }
};

// POST /companies/:id/bills/:billId/paid { method, reference, paidOn }
const markPaid = async (req, res) => {
  try {
    const { paid, error } = paymentOf(req.body, req);
    if (error) return bad(res, error);
    if (![req.params.id, req.params.billId].every((id) => mongoose.isValidObjectId(id))) return notFound(res, "Bill");
    const bill = await CompanyBill.findOneAndUpdate(
      { _id: req.params.billId, company: req.params.id, paidOn: null },
      { $set: paid },
      { returnDocument: "after" },
    );
    if (!bill) return notFound(res, "Unpaid bill");
    if (bill.months) {
      await Company.updateOne({ _id: bill.company }, { paused: false }); // as when they pay with a new plan
      forgetEveryone();
    }
    return ok(res, { bill: billView(bill) });
  } catch (error) {
    return fail(res, "Failed to mark it paid", error);
  }
};

module.exports = { listCompanies, getUse, getCompany, getQuote, onboard, updateCompany, setLogo, fillExamples, purchase, extendTrial, markPaid, _internals: { addMonths, monthsLeft, moveOf } };

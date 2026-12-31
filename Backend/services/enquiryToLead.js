// Puts every website enquiry into BuzingBee's own CRM (the client marked `own`) as a lead,
// verified or not. Whether the number is verified is read from the enquiry (leadController), so
// it is never kept twice. It goes to the people of the service it asks for (leadAssign.js); with
// nobody there it is nobody's until the CRM's owner gives it to someone.
const Lead = require("../models/Lead");
const Company = require("../models/Company");
const Enquiry = require("../models/Enquiry");
const { nextLeadId } = require("../models/Counter");
const { HOME_ID, inCompany } = require("../utils/tenant");
const { SERVICE_LABELS, SITE_LABELS } = require("./leadAlert");
const { getLeadOptions } = require("./leadOptions");
const { leadGiver } = require("./leadAssign");
const { notifyInBackground } = require("./pushService");

// Website budget ranges, as the most the visitor said they would spend
const BUDGET_AMOUNTS = {
  "below-5k": 5000,
  "5k-10k": 10000,
  "10k-25k": 25000,
  "25k-50k": 50000,
  "50k-1l": 100000,
  "above-1l": 100000,
};

// The open lead this person already has, however its number was typed
// ponytail: reads every open lead's number; index the last 10 digits past a few thousand
const openLeadOf = async (phone) => {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  if (digits.length < 10) return null;
  const leads = await Lead.find({ dealStatus: "open", phone: new RegExp(`${digits.split("").join("\\D*")}\\D*$`) }).sort({ createdAt: -1 });
  return leads.find((l) => !Lead.isClosed(l)) || null;
};

const addNote = (lead, note, at, changes = {}) =>
  Lead.updateOne({ _id: lead._id }, { $push: { activities: { type: "note", note, at, byName: "Website" } }, $set: changes });

// Returns the lead (existing or new); never creates two leads for one enquiry, nor for
// someone who fills in the form again
const createLeadFromEnquiry = async (enquiry) => {
  const existing = await Lead.findOne({ enquiry: enquiry._id });
  if (existing) {
    if (enquiry.phoneVerified) await addNote(existing, "WhatsApp number verified.", new Date());
    return existing;
  }

  const askedAt = enquiry.createdAt || new Date();
  const label = SERVICE_LABELS[enquiry.service] || enquiry.service || "not specified";
  const about = enquiry.site && enquiry.site !== "buzingbee" ? `${label} (${SITE_LABELS[enquiry.site] || enquiry.site})` : label;

  const known = await openLeadOf(enquiry.phone);
  if (known) {
    // The lead stays with its verified enquiry, if it has one; the other one is archived
    const keep = known.enquiry && (await Enquiry.exists({ _id: known.enquiry, phoneVerified: true }));
    const done = keep ? enquiry._id : known.enquiry;
    if (done) await Enquiry.updateOne({ _id: done }, { status: "archived" });
    const answered = known.lastContactAt && known.lastContactAt >= askedAt;
    await addNote(known, `Asked again on the website for ${about}: ${String(enquiry.message || "").slice(0, 500)}`, askedAt, {
      ...(keep ? {} : { enquiry: enquiry._id }),
      ...(answered ? {} : { nextFollowUpAt: new Date() }), // back to the top of today's calls
    });
    return known;
  }

  const { products } = await getLeadOptions();
  const services = !enquiry.service ? [] : [products.some((p) => p.value === enquiry.service) ? enquiry.service : "other"];
  const owner = (await leadGiver(products))(services);
  const amount = BUDGET_AMOUNTS[enquiry.budget] ?? null;

  const lead = new Lead({
    businessName: enquiry.name,
    contactPerson: enquiry.name,
    phone: enquiry.phone,
    email: enquiry.email,
    source: "website",
    // only an enquiry from before this one was already answered (utils/enquiriesToLeads.js)
    stage: enquiry.status === "replied" ? "contacted" : "new",
    services,
    ...(owner && { owner }),
    temperature: "warm",
    budget: amount ? { type: "estimated", amount } : { type: "unknown", amount: null },
    mainProblem: String(enquiry.message || "").slice(0, 2000),
    enquiry: enquiry._id,
    createdAt: askedAt,
  });
  lead.activities.push({
    type: "note",
    note: `Website enquiry for ${about}.${enquiry.phoneVerified ? " WhatsApp number verified." : ""} Created automatically.`,
    at: askedAt,
    byName: "Website",
  });
  await lead.validate(); // reject before using up a lead number
  lead.leadId = await nextLeadId();
  await lead.save();
  if (owner) notifyInBackground(owner, { title: "New lead assigned", body: `${lead.businessName} (${lead.leadId})`, data: { type: "lead", leadId: lead._id } });
  return lead;
};

// Before BuzingBee is onboarded they wait in its back office (utils/leadsToOwnCrm.js moves them)
const leadsCompany = async () => (await Company.findOne({ own: true }).sort({ createdAt: 1 }).select("_id").lean())?._id || HOME_ID;
// A client asking for support is not a new sale: it stays in Enquiries (null)
const leadFor = async (enquiry) => (enquiry.service === "support" ? null : inCompany(await leadsCompany(), () => createLeadFromEnquiry(enquiry)));
module.exports = { createLeadFromEnquiry: leadFor, leadsCompany, openLeadOf };

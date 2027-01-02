const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const Admin = require("../models/Admin");
const Enquiry = require("../models/Enquiry");
const { nextLeadId } = require("../models/Counter");
const { tell } = require("../services/notices");

// Tell a lead's new owner, under the bell and on their phone, unless they assigned it to themselves.
const pushAssigned = (req, ownerId, body, leadId) => {
  if (!ownerId || String(ownerId) === String(req.admin.id)) return;
  tell(ownerId, { title: "New lead assigned", body, data: { type: "lead", leadId } });
};
const { LISTS, getLeadOptions, saveLeadOptions, checkLeadOptions, checkRequired, cleanCustom, OptionsError } = require("../services/leadOptions");
const { leadGiver } = require("../services/leadAssign");
const { stopped } = require("../services/whatsappOffers");
const { toWhatsApp, welcomeLead } = require("../services/whatsappSend");
const { escapeRegex } = require("../utils/validate");
const { errorDetail } = require("../utils/errors");
const { last10 } = require("../models/CallRecord");

const fail = (res, message, error) => {
  // a custom field value that doesn't fit its field
  if (error?.name === "OptionsError" || error instanceof OptionsError) return res.status(400).json({ success: false, message: error.message });
  // Schema checks (enum, required, custom reasons) are the caller's mistake
  if (error?.name === "ValidationError" || error?.name === "CastError") {
    const first = Object.values(error.errors || {})[0];
    return res.status(400).json({ success: false, message: first?.message || error.message });
  }
  return res.status(500).json({ success: false, message, error: errorDetail(error) });
};
const bad = (res, message) => res.status(400).json({ success: false, message });
const notFound = (res) => res.status(404).json({ success: false, message: "Lead not found" });

// Which leads: Lead.visibleTo. What may be done with them: the routes, and below where one
// request can do several things
const may = (req, permission) => Admin.can(req.admin, permission);
const denied = (res, message) => res.status(403).json({ success: false, message });

const TEXT_FIELDS = [
  "businessName",
  "contactPerson",
  "phone",
  "email",
  "source",
  "industry",
  "temperature",
  "disqualifyReason",
  "stage",
  "lostReason",
  "nextAction",
  "currentMarketing",
  "mainProblem",
  "decisionMaker",
  "interest",
];
const DATE_FIELDS = ["lastContactAt", "nextFollowUpAt", "meetingAt"];

const applyFields = (lead, body, options) => {
  if (body.custom !== undefined && options) {
    lead.custom = cleanCustom(body.custom, options.fields, lead.custom);
    lead.markModified("custom");
  }
  TEXT_FIELDS.forEach((k) => {
    if (body[k] !== undefined) lead[k] = body[k] == null ? "" : String(body[k]);
  });
  DATE_FIELDS.forEach((k) => {
    if (body[k] !== undefined) lead[k] = body[k] || null;
  });
  if (body.services !== undefined) lead.services = Array.isArray(body.services) ? body.services : [];
  if (body.proposalValue !== undefined) {
    lead.proposalValue = body.proposalValue === "" || body.proposalValue == null ? null : Number(body.proposalValue);
  }
  if (body.budget !== undefined) {
    const { type, amount } = body.budget || {};
    lead.budget = {
      type: type || "unknown",
      amount: amount === "" || amount == null ? null : Number(amount),
    };
  }
  if (body.doNotContact !== undefined) lead.doNotContact = Boolean(body.doNotContact);
};

// Their yes to WhatsApp offers, { yes, how }: kept with the day and who wrote it down. What is wrong, or null
const setOffers = async (lead, offers, admin) => {
  if (offers === undefined || (!offers?.yes && !lead.offers?.yes)) return null;
  if (!offers?.yes) {
    lead.offers = { yes: false, how: "", at: new Date(), byName: admin.username };
    return null;
  }
  const how = typeof offers.how === "string" ? offers.how.trim().slice(0, 100) : "";
  if (!how) return "Say where they said yes";
  if (lead.offers?.yes && lead.offers.how === how) return null; // a form saved again: when and by whom stays
  const phone = toWhatsApp(lead.phone);
  if (phone && (await stopped(phone)).size) return "They wrote STOP on WhatsApp. Only they can take it back, by writing START.";
  lead.offers = { yes: true, how, at: new Date(), byName: admin.username };
  return null;
};

// Without "Give leads to others" they own what they create
const resolveOwner = async (req, requested) => {
  if (!may(req, "assign.update") || !requested) return req.admin.id;
  if (!mongoose.isValidObjectId(requested)) return null;
  // The owner must be able to open leads, or this one would be invisible to them
  const owner = await Admin.findById(requested).select(Admin.CRM_FIELDS).populate(Admin.ROLE_FIELDS).lean();
  return Admin.canTakeLeads(owner) ? requested : null;
};

// Who works the lead, with their names, for the screens
const PEOPLE = [
  { path: "owner", select: "username email phone telecaller.callingNumber" },
  { path: "partner", select: "username" },
];

const findLead = (req) =>
  mongoose.isValidObjectId(req.params.id) ? Lead.findOne({ _id: req.params.id, ...Lead.visibleTo(req.admin) }) : null;

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

// The lead as the screens get it, with whether its number was verified on the website
const withVerified = async (leads) => {
  const ids = leads.map((l) => l.enquiry).filter(Boolean);
  const verified = new Set(ids.length ? (await Enquiry.distinct("_id", { _id: { $in: ids }, phoneVerified: true })).map(String) : []);
  return leads.map((l) => ({ ...l.toObject(), phoneVerified: verified.has(String(l.enquiry)) }));
};
const sendLead = async (res, lead, status = 200) => {
  const [shown] = await withVerified([lead]);
  return res.status(status).json({ success: true, lead: shown });
};
// The enquiry of a deleted lead is finished with too, or it would count as new for ever
const archiveEnquiries = (ids) => Enquiry.updateMany({ _id: { $in: ids.filter(Boolean) } }, { status: "archived" });

const getLeads = async (req, res) => {
  try {
    const { temperature, stage, owner, dealStatus, followUp } = req.query;
    const query = {};
    if (temperature) query.temperature = temperature;
    if (stage) query.stage = stage;
    if (dealStatus) query.dealStatus = dealStatus;
    if (owner && mongoose.isValidObjectId(owner)) Object.assign(query, Lead.workedBy(owner));
    // last: someone who only sees their own can't ask for another's
    Object.assign(query, Lead.visibleTo(req.admin));
    if (followUp === "due") query.nextFollowUpAt = { $ne: null, $lte: endOfToday() };
    // the top bar's search: the few newest that match
    const search = String(req.query.search || "").trim().slice(0, 100);
    if (search) query.$or = ["businessName", "contactPerson", "phone", "leadId"].map((f) => ({ [f]: { $regex: escapeRegex(search), $options: "i" } }));
    // Only the latest activity: the list shows "last thing that happened"
    const leads = await Lead.find(query)
      .slice("activities", -1)
      .populate(PEOPLE.map(({ path }) => ({ path, select: "username" })))
      .sort({ createdAt: -1 })
      .limit(search ? 6 : 0);
    return res.json({ success: true, leads: await withVerified(leads) });
  } catch (error) {
    return fail(res, "Failed to fetch leads", error);
  }
};

// PUT /leads/view { order, hidden, board, own }: how this person arranged the stage arrows and the
// board's columns. order and hidden are arrows' values, board the ones taken away on the board
// (null: the same as hidden); own: the arrows they made, each a name and what it filters by
const ARROW = { date: ["", "added", "assigned", "followUp", "contacted"], when: ["today", "yesterday", "week", "month"], temperature: ["", ...Lead.TEMPERATURES] };
const arrowValues = (list) => Array.isArray(list) && list.length <= 200 && list.every((v) => typeof v === "string" && v.length <= 80);
const cleanArrow = (a) => {
  const arrow = { value: a?.value, label: String(a?.label ?? "").trim(), date: a?.date || "", when: a?.when || "today", stage: [].concat(a?.stage || []), temperature: a?.temperature || "" };
  const good =
    /^own:[\w-]{1,40}$/.test(arrow.value) &&
    arrow.label.length > 0 &&
    arrow.label.length <= 30 &&
    arrowValues(arrow.stage) &&
    Object.entries(ARROW).every(([k, allowed]) => allowed.includes(arrow[k]));
  return good ? arrow : null;
};
const saveView = async (req, res) => {
  try {
    const { order, hidden, board = null, own } = req.body || {};
    if (![order, hidden, board || []].every(arrowValues) || !Array.isArray(own)) return bad(res, "Could not read the arrows");
    if (own.length > 20) return bad(res, "You can make up to 20 arrows");
    const mine = own.map(cleanArrow);
    if (mine.includes(null)) return bad(res, "Give the arrow a name (up to 30 letters) and choose what it shows");
    await Admin.updateOne({ _id: req.admin.id }, { $set: { leadView: { order, hidden, board: board || null, own: mine } } });
    return res.json({ success: true });
  } catch (error) {
    return fail(res, "Failed to save the arrows", error);
  }
};

const getLead = async (req, res) => {
  try {
    const lead = await findLead(req)
      ?.populate(PEOPLE)
      .populate("activities.callRecord", "recording"); // timeline calls: their recording, to play
    if (!lead) return notFound(res);
    return sendLead(res, lead);
  } catch (error) {
    return fail(res, "Failed to fetch lead", error);
  }
};

const createLead = async (req, res) => {
  try {
    const body = req.body || {};
    if (!String(body.businessName || "").trim()) return bad(res, "Enter the business name");
    const options = await getLeadOptions();
    // nobody chosen by someone who gives leads out: by its services, or else their own
    const byService = !body.owner && may(req, "assign.update") ? (await leadGiver(options.products))(body.services) : null;
    const owner = byService || (await resolveOwner(req, body.owner));
    if (!owner) return bad(res, "Choose a sales owner who has CRM access");

    const lead = new Lead({ owner, createdBy: req.admin.id });
    applyFields(lead, body, options);
    const wrong = checkLeadOptions(lead, options) || checkRequired(lead, options) || (await setOffers(lead, body.offers, req.admin));
    if (wrong) return bad(res, wrong);
    await lead.validate(); // reject before using up a lead number
    lead.leadId = await nextLeadId();
    await lead.save();
    pushAssigned(req, owner, `${lead.businessName} (${lead.leadId})`, lead._id);
    welcomeLead(lead); // not the leads of a file: that can be an old list
    return sendLead(res, lead, 201);
  } catch (error) {
    return fail(res, "Failed to create lead", error);
  }
};

const updateLead = async (req, res) => {
  try {
    const lead = await findLead(req);
    if (!lead) return notFound(res);
    const body = req.body || {};
    const givenTo = []; // who has it from now on, to tell them
    if (body.businessName !== undefined && !String(body.businessName).trim()) {
      return bad(res, "Enter the business name");
    }
    if (body.owner !== undefined && String(body.owner) !== String(lead.owner)) {
      if (!may(req, "assign.update")) return denied(res, "Your role can't give leads to others");
      const owner = await resolveOwner(req, body.owner);
      if (!owner) return bad(res, "Choose a sales owner who has CRM access");
      lead.owner = owner;
      if (String(owner) !== String(lead.partner)) givenTo.push(owner);
    }
    if (body.partner !== undefined && String(body.partner || "") !== String(lead.partner || "")) {
      if (!may(req, "assign.update")) return denied(res, "Your role can't give leads to others");
      const partner = body.partner ? await resolveOwner(req, body.partner) : null;
      if (body.partner && !partner) return bad(res, "Choose someone who has CRM access");
      if (partner && String(partner) !== String(lead.owner)) givenTo.push(partner);
      lead.partner = partner;
    }
    const options = await getLeadOptions();
    const before = lead.toObject();
    applyFields(lead, body, options);
    const wrong = checkLeadOptions(lead, options) || checkRequired(lead, options, before) || (await setOffers(lead, body.offers, req.admin));
    if (wrong) return bad(res, wrong);
    // nobody's until now (a website enquiry that didn't say what for)
    if (!lead.owner && body.services !== undefined) {
      const owner = (await leadGiver(options.products))(lead.services);
      if (owner) {
        lead.owner = owner;
        givenTo.push(owner);
      }
    }
    await lead.save();
    givenTo.forEach((id) => pushAssigned(req, id, `${lead.businessName} (${lead.leadId})`, lead._id));
    await lead.populate(PEOPLE);
    return sendLead(res, lead);
  } catch (error) {
    return fail(res, "Failed to update lead", error);
  }
};

const deleteLead = async (req, res) => {
  try {
    const lead = mongoose.isValidObjectId(req.params.id) ? await Lead.findOneAndDelete({ _id: req.params.id, ...Lead.visibleTo(req.admin) }) : null;
    if (!lead) return notFound(res);
    if (lead.enquiry) await archiveEnquiries([lead.enquiry]);
    return res.json({ success: true, message: "Lead deleted" });
  } catch (error) {
    return fail(res, "Failed to delete lead", error);
  }
};

// Several leads at once: { ids, action: "assign" | "stage" | "delete", owner, stage, lostReason }.
// Each lead is saved on its own so the stage rules (deal status, milestones) still run.
const BULK_LIMIT = 500;
const bulkUpdate = async (req, res) => {
  try {
    const { ids, action, owner, stage, lostReason } = req.body || {};
    const list = Array.isArray(ids) ? [...new Set(ids.map(String))].filter((id) => mongoose.isValidObjectId(id)) : [];
    if (!list.length) return bad(res, "Select at least one lead");
    if (list.length > BULK_LIMIT) return bad(res, `Select at most ${BULK_LIMIT} leads at a time`);
    if (!["assign", "stage", "delete"].includes(action)) return bad(res, "Unknown action");
    if (!may(req, { assign: "assign.update", stage: "leads.update", delete: "leads.delete" }[action])) {
      return denied(res, "Your role doesn't allow this");
    }
    const filter = { _id: { $in: list }, ...Lead.visibleTo(req.admin) };

    if (action === "delete") {
      const enquiries = await Lead.distinct("enquiry", filter);
      const { deletedCount } = await Lead.deleteMany(filter);
      await archiveEnquiries(enquiries);
      return res.json({ success: true, count: deletedCount });
    }

    let changes;
    if (action === "assign") {
      const newOwner = await resolveOwner(req, owner);
      if (!owner || !newOwner) return bad(res, "Choose a sales owner who has CRM access");
      changes = { owner: newOwner, partner: null }; // theirs alone from now on
    } else {
      const { stages, lostReasons } = await getLeadOptions();
      if (!stages.some((s) => s.value === stage)) return bad(res, "Choose a stage");
      if (stage === "lost") {
        if (!lostReasons.some((o) => o.value === lostReason)) return bad(res, "Choose why the deals were lost");
      }
      changes = { stage, ...(stage === "lost" ? { lostReason } : {}) };
    }

    const leads = await Lead.find(filter);
    const moved = []; // leads that actually changed owner, for one summary push
    for (const lead of leads) {
      if (changes.owner && String(lead.owner) !== String(changes.owner)) moved.push(lead);
      lead.set(changes);
      await lead.save();
    }
    if (moved.length) {
      pushAssigned(
        req,
        changes.owner,
        moved.length === 1 ? `${moved[0].businessName} (${moved[0].leadId})` : `${moved.length} leads assigned to you`,
        moved.length === 1 ? moved[0]._id : "",
      );
    }
    return res.json({ success: true, count: leads.length });
  } catch (error) {
    return fail(res, "Failed to update the leads", error);
  }
};

const addActivity = async (req, res) => {
  try {
    const lead = await findLead(req);
    if (!lead) return notFound(res);
    const { type, note, at } = req.body || {};
    if (!Lead.ACTIVITY_TYPES.includes(type)) return bad(res, "Choose what kind of activity this was");
    if (at && Number.isNaN(new Date(at).getTime())) return bad(res, "Invalid date");
    if (type === "note" && !String(note || "").trim()) return bad(res, "Write the note");
    lead.logActivity({ type, note, at, by: req.admin.id, byName: req.admin.username });
    await lead.save();
    await lead.populate(PEOPLE);
    return sendLead(res, lead, 201);
  } catch (error) {
    return fail(res, "Failed to log activity", error);
  }
};

const deleteActivity = async (req, res) => {
  try {
    const lead = await findLead(req);
    if (!lead) return notFound(res);
    const activity = lead.activities.id(req.params.activityId);
    if (!activity) return res.status(404).json({ success: false, message: "Activity not found" });
    // Only the person who logged it, or someone who may delete the lead itself
    if (!may(req, "leads.delete") && String(activity.by) !== req.admin.id) {
      return denied(res, "You can only remove your own entries");
    }
    activity.deleteOne();
    await lead.save();
    await lead.populate(PEOPLE);
    return sendLead(res, lead);
  } catch (error) {
    return fail(res, "Failed to remove activity", error);
  }
};

// ---- CSV import -------------------------------------------------------------
// The admin panel parses the file and posts { rows: [{ "<column header>": "<cell>" }] }.
// Column names are free: common names map to lead fields (case, spaces and symbols
// ignored), and any other column is kept as a note on the lead so nothing is lost.
const IMPORT_LIMIT = 1000;
const key = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const COLUMN_ALIASES = {
  businessName: ["businessname", "business", "company", "companyname", "brand", "organisation", "organization"],
  contactPerson: ["contactperson", "contact", "contactname", "name", "person", "fullname"],
  phone: ["phone", "mobile", "phonenumber", "mobilenumber", "whatsapp", "whatsappnumber", "contactnumber", "number"],
  email: ["email", "emailaddress", "emailid", "mail"],
  source: ["source", "leadsource"],
  industry: ["industry", "category", "niche", "businesstype"],
  services: ["services", "service", "requiredservice", "requiredservices"],
  owner: ["owner", "salesowner", "assignedto"],
  temperature: ["temperature", "temp"],
  disqualifyReason: ["disqualifyreason", "notqualifiedreason"],
  stage: ["stage", "status"],
  lostReason: ["lostreason"],
  budgetType: ["budgettype"],
  budget: ["budget", "budgetamount"],
  proposalValue: ["proposalvalue", "proposal"],
  nextFollowUpAt: ["nextfollowup", "followup", "followupdate", "nextfollowupat"],
  nextAction: ["nextaction"],
  currentMarketing: ["currentmarketing"],
  mainProblem: ["mainproblem", "problem"],
  decisionMaker: ["decisionmaker"],
  interest: ["interest", "interestlevel"],
  doNotContact: ["donotcontact", "dnc"],
  note: ["note", "notes", "remarks", "remark", "comment", "comments"],
  // written by the export, worked out again on import
  ignore: ["leadid", "deal", "dealstatus", "created", "createdat"],
};
const COLUMN_FIELD = Object.fromEntries(
  Object.entries(COLUMN_ALIASES).flatMap(([field, names]) => names.map((n) => [n, field])),
);
// "Meeting booked", "meeting_booked" and "meeting-booked" all match the same value
const pick = (list, value) => list.find((v) => key(v) === key(value));
const TRUE_WORDS = ["yes", "y", "true", "1"];

// One CSV row -> lead fields, or a message saying what is wrong with it
// Option from a master list matching the cell by value or label
const pickOption = (list, value) => list.find((o) => key(o.value) === key(value) || key(o.label) === key(value));

const rowToLead = (row, owners, canAssign, options) => {
  const data = {};
  const extra = [];
  const custom = {};
  for (const [header, raw] of Object.entries(row || {})) {
    const value = String(raw ?? "").trim();
    if (!value) continue;
    // the client's own name for a built-in field comes first: the export uses it
    const named = options.builtins.find((f) => key(f.label) && key(f.label) === key(header));
    const field = named && named.value !== "meetingAt" ? named.value : COLUMN_FIELD[key(header)]; // a meeting stays a note
    if (field === "ignore") continue;
    // a column named like one of the admin's lead fields fills that field
    const own = !field && options.fields.find((f) => key(f.label) === key(header) || key(f.value) === key(header));
    if (own) custom[own.value] = value;
    else if (!field) extra.push(`${String(header).trim()}: ${value}`);
    else if (field === "note") extra.unshift(value);
    else data[field] = value;
  }
  if (!data.businessName) return { error: "Business name is empty" };

  const lead = { ...data, services: [], extra, custom };
  lead.source = pickOption(options.sources, data.source)?.value || "other";
  if (data.industry) lead.industry = pickOption(options.industries, data.industry)?.label || data.industry;
  if (data.lostReason !== undefined) {
    lead.lostReason = pickOption(options.lostReasons, data.lostReason)?.value;
    if (!lead.lostReason) return { error: `Unknown lost reason "${data.lostReason}"` };
  }
  lead.services = [
    ...new Set(
      (data.services || "")
        .split(/[,;|]/)
        .filter((s) => s.trim())
        .map((s) => pickOption(options.products, s)?.value || "other"),
    ),
  ];
  if (data.stage !== undefined) {
    lead.stage = pickOption(options.stages, data.stage)?.value;
    if (!lead.stage) return { error: `Unknown stage "${data.stage}"` };
  }
  for (const [field, list] of [
    ["temperature", Lead.TEMPERATURES],
    ["interest", Lead.INTEREST_LEVELS],
  ]) {
    if (data[field] === undefined) continue;
    lead[field] = pick(list, data[field]);
    if (!lead[field]) return { error: `Unknown ${field} "${data[field]}"` };
  }
  for (const field of ["budget", "proposalValue"]) {
    if (data[field] === undefined) continue;
    const n = Number(data[field].replace(/[₹,\s]/g, ""));
    if (!Number.isFinite(n) || n < 0) return { error: `${field} "${data[field]}" is not a number` };
    lead[field] = n;
  }
  if (lead.budget !== undefined || data.budgetType) {
    const type = pick(Lead.BUDGET_TYPES, data.budgetType) || (lead.budget != null ? "estimated" : "unknown");
    lead.budget = { type, amount: lead.budget ?? null };
  }
  delete lead.budgetType;
  if (data.nextFollowUpAt) {
    const d = new Date(data.nextFollowUpAt);
    if (Number.isNaN(d.getTime())) return { error: `Next follow-up "${data.nextFollowUpAt}" is not a date` };
    lead.nextFollowUpAt = d;
  }
  if (data.doNotContact !== undefined) lead.doNotContact = TRUE_WORDS.includes(data.doNotContact.toLowerCase());
  delete lead.owner;
  if (data.owner && canAssign) {
    const owner = owners.find((o) => o.username.toLowerCase() === data.owner.toLowerCase());
    if (!owner) return { error: `Owner "${data.owner}" not found or has no CRM access` };
    lead.owner = owner._id;
  }
  return { lead };
};

// POST /leads/import — creates the rows' leads; skips ones whose phone or email is
// already in the CRM (or earlier in the same file); reports every skipped/failed row.
const importLeads = async (req, res) => {
  try {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || !rows.length) return bad(res, "The file has no rows to import");
    if (rows.length > IMPORT_LIMIT) return bad(res, `Import at most ${IMPORT_LIMIT} leads at a time`);

    const manager = may(req, "assign.update");
    const owners = manager
      ? (await Admin.find().select(`username ${Admin.CRM_FIELDS}`).populate(Admin.ROLE_FIELDS).lean()).filter(Admin.canTakeLeads)
      : [];
    // ponytail: loads every lead's phone/email to spot duplicates; fine at CRM size
    const options = await getLeadOptions();
    const giveTo = manager ? await leadGiver(options.products) : () => null;
    const given = new Map(); // person -> how many, to tell each once
    const existing = await Lead.find().select("phone email").lean();
    const phones = new Set(existing.map((l) => last10(l.phone)).filter((p) => p.length === 10));
    const emails = new Set(existing.map((l) => l.email).filter(Boolean));

    const created = [];
    const skipped = [];
    const failed = [];
    for (const [i, row] of rows.entries()) {
      const line = i + 2; // row 1 of the file is the header
      const { lead: fields, error } = rowToLead(row, owners, manager, options);
      if (error) {
        failed.push({ row: line, message: error });
        continue;
      }
      const phone = last10(fields.phone);
      const email = String(fields.email || "").toLowerCase();
      if ((phone.length === 10 && phones.has(phone)) || (email && emails.has(email))) {
        skipped.push({ row: line, message: `${fields.businessName}: phone or email already in the CRM` });
        continue;
      }
      try {
        const byService = fields.owner ? null : giveTo(fields.services);
        const lead = new Lead({ owner: fields.owner || byService || req.admin.id, createdBy: req.admin.id });
        applyFields(lead, fields, options);
        if (fields.extra.length) {
          lead.activities.push({ type: "note", note: fields.extra.join("\n"), by: req.admin.id, byName: req.admin.username });
        }
        await lead.validate(); // reject before using up a lead number
        lead.leadId = await nextLeadId();
        await lead.save();
        created.push(lead.leadId);
        if (byService) given.set(byService, (given.get(byService) || 0) + 1);
        if (phone.length === 10) phones.add(phone);
        if (email) emails.add(email);
      } catch (err) {
        const first = Object.values(err.errors || {})[0];
        failed.push({ row: line, message: first?.message || err.message });
      }
    }
    for (const [id, n] of given) pushAssigned(req, id, `${n} lead${n === 1 ? "" : "s"} assigned to you`, "");
    return res.json({ success: true, created: created.length, leadIds: created, skipped, failed });
  } catch (error) {
    return fail(res, "Failed to import leads", error);
  }
};

// GET /leads/options — the master lists for the lead dropdowns (everyone in the CRM)
const getOptions = async (_req, res) => {
  try {
    // locked: options the system relies on, which can be renamed but not removed
    const locked = Object.fromEntries(Object.entries(LISTS).map(([name, l]) => [name, l.locked]));
    return res.json({ success: true, options: await getLeadOptions(), locked });
  } catch (error) {
    return fail(res, "Failed to load lead options", error);
  }
};

// PUT /leads/options — body: any of the lists, each [{ value?, label, ... }], and `moved` for the
// leads of what is taken off a list (see saveLeadOptions)
const updateOptions = async (req, res) => {
  try {
    return res.json({ success: true, options: await saveLeadOptions(req.body || {}) });
  } catch (error) {
    if (error instanceof OptionsError) return bad(res, error.message);
    return fail(res, "Failed to save lead options", error);
  }
};

// Monday 00:00 of the current week
const startOfWeek = (now = new Date()) => {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

// Weekly benchmarks the sales team works to
const TARGETS = {
  prospects: 50,
  outreach: 40,
  conversations: 15,
  qualified: 8,
  meetings: 4,
  proposals: 2,
  followUps: 100,
};

// ponytail: counts in memory over the scoped leads; move to an aggregation if leads reach tens of thousands
const weeklyNumbers = (leads, now = new Date()) => {
  const from = startOfWeek(now);
  const inWeek = (d) => d && new Date(d) >= from && new Date(d) <= now;
  const count = (fn) => leads.filter(fn).length;
  const activities = leads.flatMap((l) => l.activities || []).filter((a) => inWeek(a.at));
  const contactsDone = activities.filter((a) => Lead.CONTACT_TYPES.includes(a.type)).length;
  // Due earlier than today and still not done (today's are not late yet)
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const overdue = count((l) => l.nextFollowUpAt && new Date(l.nextFollowUpAt) < today && !Lead.isClosed(l));
  return {
    from,
    prospects: count((l) => inWeek(l.createdAt)),
    outreach: count((l) => inWeek(l.firstContactAt)),
    conversations: activities.filter((a) => a.type === "conversation").length,
    qualified: count((l) => inWeek(l.qualifiedAt)),
    meetings: count((l) => inWeek(l.meetingBookedAt)),
    proposals: count((l) => inWeek(l.proposalSentAt)),
    // Follow-ups done this week vs. those still overdue right now
    followUps: contactsDone + overdue ? Math.round((contactsDone / (contactsDone + overdue)) * 100) : 100,
    followUpsDone: contactsDone,
    followUpsOverdue: overdue,
  };
};

const getWeeklyStats = async (req, res) => {
  try {
    // weekly targets are personal: team members get their own numbers
    const everyone = Admin.seesEveryone(req.admin);
    const query = everyone ? {} : { owner: req.admin.id };
    if (req.query.owner && everyone && mongoose.isValidObjectId(req.query.owner)) query.owner = req.query.owner;
    const leads = await Lead.find(query)
      .select("createdAt firstContactAt qualifiedAt meetingBookedAt proposalSentAt nextFollowUpAt stage temperature doNotContact activities.type activities.at")
      .lean();
    return res.json({ success: true, week: weeklyNumbers(leads), targets: TARGETS });
  } catch (error) {
    return fail(res, "Failed to load weekly numbers", error);
  }
};

module.exports = {
  getLeads,
  getLead,
  createLead,
  saveView,
  updateLead,
  deleteLead,
  bulkUpdate,
  addActivity,
  deleteActivity,
  importLeads,
  getOptions,
  updateOptions,
  getWeeklyStats,
  weeklyNumbers,
  startOfWeek,
};

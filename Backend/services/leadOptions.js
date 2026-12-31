const Settings = require("../models/Settings");
const Lead = require("../models/Lead");
const { companyKey } = require("../utils/tenant");

// Admin-managed lists behind the CRM (Settings → CRM): lead sources, industries,
// stages, lost reasons, call outcomes, products and custom lead fields.
// Each option is { value, label, ...extra }: leads store the value, so renaming a
// label updates every lead that uses it; the value never changes once created.

const HEX = /^#[0-9a-f]{6}$/i;
const MILESTONES = ["qualified", "meeting", "proposal"]; // weekly targets count these
const OUTCOME_GROUPS = ["connected", "not-connected"];
const OUTCOME_ACTIONS = ["", "follow-up", "meeting"]; // what the call desk asks for next
const FIELD_TYPES = ["text", "number", "date", "dropdown", "email", "phone", "url"];

// The fields every lead comes with. A client can rename one, ask for it on every lead, hide it (it
// stays on the leads that have it) or remove it (it shows nowhere; what is filled in is kept).
// NEEDED: the CRM works with these, so they stay. FILLED: never empty, so nothing to ask for
const BUILTINS = [
  ["businessName", "Business name"],
  ["contactPerson", "Contact person"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["source", "Lead source"],
  ["industry", "Industry"],
  ["services", "Services"],
  ["temperature", "Temperature"],
  ["stage", "Stage"],
  ["interest", "Interest"],
  ["budget", "Budget"],
  ["proposalValue", "Proposal value"],
  ["nextFollowUpAt", "Next follow-up"],
  ["meetingAt", "Meeting"],
  ["nextAction", "Next action"],
  ["currentMarketing", "Current marketing"],
  ["mainProblem", "Main problem"],
  ["decisionMaker", "Decision maker"],
];
const FILLED = ["businessName", "source", "temperature", "stage", "nextFollowUpAt"];
const NEEDED = [...FILLED, "phone"];

const LISTS = {
  sources: {
    field: "source",
    defaults: [
      { value: "hunter-x", label: "Hunter X" },
      { value: "website", label: "Website" },
      { value: "referral", label: "Referral" },
      { value: "other", label: "Other" },
    ],
    // website: leads created from website enquiries; other: fallback for imports
    locked: ["website", "other"],
  },
  industries: { field: "industry", defaults: [], locked: [], valueIsLabel: true },
  // new: where leads start; contacted: set on the first contact; won/lost close the deal.
  // The rest are the active pipeline, in order; `milestone` marks the stage a weekly
  // target counts (qualified leads, meetings booked, proposals sent).
  stages: {
    field: "stage",
    defaults: [
      { value: "new", label: "New" },
      { value: "contacted", label: "Contacted" },
      { value: "qualified", label: "Qualified", milestone: "qualified" },
      { value: "meeting-booked", label: "Meeting booked", milestone: "meeting" },
      { value: "proposal-sent", label: "Proposal sent", milestone: "proposal" },
      { value: "negotiation", label: "Negotiation" },
      { value: "won", label: "Won" },
      { value: "lost", label: "Lost" },
    ],
    locked: ["new", "contacted", "won", "lost"],
    extra: (item) => ({ milestone: MILESTONES.includes(item?.milestone) ? item.milestone : "" }),
  },
  lostReasons: {
    field: "lostReason",
    defaults: [
      { value: "budget", label: "Budget" },
      { value: "no-response", label: "No response" },
      { value: "competitor", label: "Competitor" },
      { value: "other", label: "Other" },
    ],
    locked: ["other"],
  },
  // What a caller picks after a call. Connected ones log a conversation, the rest a
  // call attempt. Archived outcomes leave the call desk but stay in the list.
  callOutcomes: {
    field: null,
    defaults: [
      { value: "interested", label: "Interested", group: "connected", color: "#10b981", action: "" },
      { value: "callback", label: "Call back later", group: "connected", color: "#3b82f6", action: "follow-up" },
      { value: "not-interested", label: "Not interested", group: "connected", color: "#ef4444", action: "" },
      { value: "meeting", label: "Meeting booked", group: "connected", color: "#8b5cf6", action: "meeting" },
      { value: "no-answer", label: "No answer", group: "not-connected", color: "#f43f5e", action: "" },
      { value: "busy", label: "Busy / cut the call", group: "not-connected", color: "#f97316", action: "" },
    ].map((o) => ({ ...o, archived: false })),
    locked: [],
    extra: (item) => ({
      group: OUTCOME_GROUPS.includes(item?.group) ? item.group : "connected",
      color: HEX.test(item?.color) ? item.color : "#64748b",
      action: OUTCOME_ACTIONS.includes(item?.action) ? item.action : "",
      archived: Boolean(item?.archived),
    }),
  },
  // What we sell; a lead's "services" are picked from here. Retired products stay on
  // the leads that have them but can't be picked again. people: who new leads for it go to, in
  // turn (services/leadAssign.js).
  products: {
    field: "services",
    defaults: [
      ["web-development", "Web Development"],
      ["mobile-app", "Mobile App"],
      ["ai-ml", "AI & ML"],
      ["seo", "SEO"],
      ["social-media", "Social Media"],
      ["ppc", "Google & Meta Ads"],
      ["email-marketing", "Email Marketing"],
      ["branding", "Branding"],
      ["ecommerce", "E-Commerce"],
      ["other", "Other"],
    ].map(([value, label]) => ({ value, label, archived: false })),
    locked: ["other"], // fallback for imports
    extra: (item) => ({ archived: Boolean(item?.archived), people: [...new Set((Array.isArray(item?.people) ? item.people : []).filter((id) => /^[0-9a-f]{24}$/.test(id)))].slice(0, 50) }),
  },
  // Extra fields on every lead, stored in lead.custom[value]. The type is fixed once
  // the field exists, so saved values keep their meaning.
  fields: {
    field: (value) => `custom.${value}`,
    defaults: [],
    locked: [],
    key: "_",
    extra: (item, prev) => {
      const type = prev?.type || (FIELD_TYPES.includes(item?.type) ? item.type : "text");
      const choices =
        type === "dropdown"
          ? [...new Set((Array.isArray(item?.options) ? item.options : []).map((o) => String(o).trim().slice(0, 60)).filter(Boolean))].slice(0, 50)
          : [];
      return { type, options: choices, archived: Boolean(item?.archived), required: Boolean(item?.required) };
    },
  },
  builtins: {
    field: null,
    defaults: BUILTINS.map(([value, label]) => ({ value, label })),
    locked: NEEDED,
    fixed: true, // always these, none added
    extra: (item, prev) => {
      const free = !NEEDED.includes(prev.value);
      return { required: FILLED.includes(prev.value) || Boolean(item?.required), archived: free && Boolean(item?.archived), removed: free && Boolean(item?.removed) };
    },
  },
};
const MAX_OPTIONS = 100;
const NAMES = Object.keys(LISTS);

const slug = (label, sep = "-") =>
  String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, sep)
    .replace(new RegExp(`^\\${sep}|\\${sep}$`, "g"), "") || "option";

const withExtra = (name, list) => (LISTS[name].extra ? list.map((o) => ({ ...o, ...LISTS[name].extra(o, o) })) : list);

const getLeadOptions = async () => {
  const doc = await Settings.findOne({ key: companyKey("main") }).select("leadOptions").lean();
  const saved = doc?.leadOptions || {};
  const options = {};
  for (const [name, { defaults, fixed }] of Object.entries(LISTS)) {
    const list = fixed ? defaults.map((d) => ({ ...d, ...saved[name]?.find((o) => o.value === d.value) })) : saved[name] || defaults;
    options[name] = withExtra(name, list);
  }
  // Industry was free text before the list existed: until the list is first saved,
  // offer the industries already typed on leads
  if (!saved.industries) {
    const typed = (await Lead.distinct("industry")).map((s) => String(s || "").trim()).filter(Boolean);
    const unique = new Map(typed.map((v) => [v.toLowerCase(), v])); // "Food" and "food" once
    options.industries = [...unique.values()].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v }));
  }
  return options;
};

class OptionsError extends Error {}

// Stages always run new, the active ones in the order given, then won, lost
const orderStages = (list) => {
  const fixed = (v) => list.find((o) => o.value === v);
  const active = list.filter((o) => !["new", "won", "lost"].includes(o.value));
  return [fixed("new"), ...active, fixed("won"), fixed("lost")].map((o) =>
    ["new", "won", "lost"].includes(o.value) ? { ...o, milestone: "" } : o,
  );
};

// Replaces the lists that are given. Every option needs a name of its own (an empty or repeated
// one is refused, never dropped: that would remove the option); new options get a value from
// their label; locked options stay. An option that leads use can only be removed with
// `moved: { list: { value: what those leads get instead } }`: another of the list, or "" for
// nothing where a lead can do without (for a field: "", what was filled in is deleted).
const CAN_BE_EMPTY = ["industries", "products", "fields"];
const saveLeadOptions = async (input = {}) => {
  const current = await getLeadOptions();
  const next = {};
  const moves = [];
  for (const name of NAMES) {
    const { field, locked, extra, valueIsLabel, defaults, fixed } = LISTS[name];
    if (!Array.isArray(input[name])) {
      next[name] = current[name];
      continue;
    }
    if (input[name].length > MAX_OPTIONS) throw new OptionsError(`Keep at most ${MAX_OPTIONS} options per list`);
    const byValue = new Map(current[name].map((o) => [o.value, o]));
    const list = [];
    const labels = new Set();
    for (const item of input[name]) {
      const label = String(item?.label ?? "").trim().slice(0, 60);
      const prev = byValue.get(item?.value);
      if (fixed && !prev) continue;
      if (!label) throw new OptionsError(prev ? `"${prev.label}" needs a name` : "Give the new one a name, or remove it");
      if (labels.has(label.toLowerCase())) throw new OptionsError(`"${label}" is in the list twice`);
      labels.add(label.toLowerCase());
      // known value: keep it (a rename); otherwise a new option
      let value = prev ? item.value : valueIsLabel ? label : slug(label, LISTS[name].key || "-");
      if (!prev) {
        const base = value;
        for (let n = 2; list.some((o) => o.value === value) || byValue.has(value); n += 1) value = `${base}${LISTS[name].key || "-"}${n}`;
      }
      list.push({ value, label, ...(extra ? extra(item, prev) : {}) });
    }
    const kept = new Set(list.map((o) => o.value));
    for (const value of fixed ? defaults.map((o) => o.value) : locked) {
      if (!kept.has(value)) list.push(byValue.get(value) || defaults.find((o) => o.value === value));
    }
    if (field) {
      for (const removed of current[name].filter((o) => !kept.has(o.value) && !locked.includes(o.value))) {
        const path = typeof field === "function" ? field(removed.value) : field;
        const used = await Lead.countDocuments({ [path]: typeof field === "function" ? { $exists: true } : removed.value });
        if (!used) continue;
        const to = input.moved?.[name]?.[removed.value];
        if (to === undefined) {
          throw new OptionsError(`"${removed.label}" is used by ${used} lead${used === 1 ? "" : "s"}; change those leads first`);
        }
        const fits = to === "" ? CAN_BE_EMPTY.includes(name) : name !== "fields" && kept.has(to) && !(name === "stages" && ["new", "won", "lost"].includes(to));
        if (!fits) throw new OptionsError(`Choose what the leads with "${removed.label}" get instead`);
        moves.push({ name, path, from: removed.value, to });
      }
    }
    next[name] = list;
  }

  next.stages = orderStages(next.stages);
  const marked = next.stages.filter((s) => s.milestone).map((s) => s.milestone);
  if (new Set(marked).size !== marked.length) throw new OptionsError("Each weekly target can count only one stage");
  if (!next.callOutcomes.some((o) => !o.archived)) throw new OptionsError("Keep at least one call outcome");

  if (input.products) {
    // only this company's own people, and only who can open leads
    const able = await require("./leadAssign").takers([...new Set(next.products.flatMap((p) => p.people))]);
    next.products = next.products.map((p) => ({ ...p, people: p.people.filter((id) => able.includes(id)) }));
  }
  if (input.fields || input.builtins) {
    const taken = new Set(next.builtins.map((o) => o.label.toLowerCase()));
    const twice = next.fields.find((f) => taken.has(f.label.toLowerCase()));
    if (twice) throw new OptionsError(`There is already a field called "${twice.label}"`);
  }

  // the leads first: if this stops halfway the old option is still there, and saving again finishes it
  for (const { name, path, from, to } of moves) {
    const quiet = { timestamps: false };
    if (name === "fields") await Lead.updateMany({ [path]: { $exists: true } }, { $unset: { [path]: "" } }, quiet);
    else if (name === "products") {
      if (to) await Lead.updateMany({ services: from }, { $addToSet: { services: to } }, quiet);
      await Lead.updateMany({ services: from }, { $pull: { services: from } }, quiet);
    } else await Lead.updateMany({ [path]: from }, { $set: { [path]: to } }, quiet);
  }
  await Settings.updateOne({ key: companyKey("main") }, { $set: { leadOptions: next } }, { upsert: true });
  stageCache.delete(companyKey("main"));
  return next;
};

// The stage list for the lead rules (order, milestones), cached briefly because every
// lead save reads it
const stageCache = new Map(); // company key -> { at, stages }
const STAGE_TTL = 30000;
const getStages = async () => {
  const key = companyKey("main");
  const cached = stageCache.get(key);
  if (cached && Date.now() - cached.at < STAGE_TTL) return cached.stages;
  const doc = await Settings.findOne({ key }).select("leadOptions.stages").lean();
  const stages = withExtra("stages", doc?.leadOptions?.stages || LISTS.stages.defaults);
  stageCache.set(key, { at: Date.now(), stages });
  return stages;
};

// Message for a lead whose list values are not in the lists, or null. A saved lead is checked only
// for what changed: one that came from the app or an import may have a source of its own
const checkLeadOptions = (lead, options) => {
  const changed = (field) => lead.isNew || lead.isModified(field);
  if (changed("source") && !options.sources.some((o) => o.value === lead.source)) return "Choose a lead source from the list";
  if (changed("lostReason") && lead.lostReason && !options.lostReasons.some((o) => o.value === lead.lostReason)) {
    return "Choose a lost reason from the list";
  }
  if (!changed("services")) return null;
  const products = new Set(options.products.map((o) => o.value));
  if ((lead.services || []).some((s) => !products.has(s))) return "Choose services from the products list";
  return null;
};

const EMPTY = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
const valueOf = (lead, key) => (key === "budget" ? lead.budget?.amount : lead[key]);
// Message for a lead without a field the client asks for, or null. A new lead needs them all; a
// saved one only keeps what it had (`before`: its values until now), so an older lead can still be
// worked. Only for what is typed in the CRM: calls, enquiries, the app and imports never wait for it
const checkRequired = (lead, options, before) => {
  const lost = (now, was) => EMPTY(now) && (!before || !EMPTY(was));
  const missing =
    options.builtins.find((f) => f.required && !FILLED.includes(f.value) && !f.archived && !f.removed && lost(valueOf(lead, f.value), valueOf(before || {}, f.value))) ||
    options.fields.find((f) => f.required && !f.archived && lost(lead.custom?.[f.value], before?.custom?.[f.value]));
  return missing ? `Fill in ${missing.label}` : null;
};

// Body custom values -> clean { key: value } for the defined fields (unknown keys
// dropped, empty values removed). Throws OptionsError with a readable message.
const cleanCustom = (input, fields, current = {}) => {
  const out = { ...(current || {}) };
  for (const f of fields) {
    if (!input || !(f.value in input)) continue;
    let v = input[f.value];
    if (v === null || v === undefined || String(v).trim() === "") {
      delete out[f.value];
      continue;
    }
    v = String(v).trim().slice(0, 500);
    if (v === String(current?.[f.value])) continue; // as it was, even if its choice has left the list since
    if (f.type === "number") {
      const n = Number(v.replace(/[₹,\s]/g, ""));
      if (!Number.isFinite(n)) throw new OptionsError(`${f.label} must be a number`);
      out[f.value] = n;
    } else if (f.type === "date") {
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) throw new OptionsError(`${f.label} must be a date`);
      out[f.value] = d.toISOString();
    } else if (f.type === "dropdown") {
      const choice = f.options.find((o) => o.toLowerCase() === v.toLowerCase());
      if (!choice) throw new OptionsError(`Choose ${f.label} from its list`);
      out[f.value] = choice;
    } else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      throw new OptionsError(`${f.label} must be an email address`);
    } else out[f.value] = v;
  }
  return out;
};

module.exports = {
  LISTS,
  MILESTONES,
  getLeadOptions,
  saveLeadOptions,
  checkLeadOptions,
  checkRequired,
  cleanCustom,
  getStages,
  OptionsError,
};

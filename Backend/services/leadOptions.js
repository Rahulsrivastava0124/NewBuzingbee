const Settings = require("../models/Settings");
const Lead = require("../models/Lead");

// Admin-managed master lists for the lead dropdowns: lead source, industry, lost reason.
// Each option is { value, label }: leads store the value, so renaming a label updates
// every lead that uses it; the value never changes once created.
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
  industries: { field: "industry", defaults: [], locked: [] },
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
};
const MAX_OPTIONS = 100;

const slug = (label) =>
  String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "option";

const getLeadOptions = async () => {
  const doc = await Settings.findOne({ key: "main" }).select("leadOptions").lean();
  const saved = doc?.leadOptions || {};
  const options = {};
  for (const [name, { defaults }] of Object.entries(LISTS)) options[name] = saved[name] || defaults;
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

// Replaces the lists. Labels are trimmed and de-duplicated; new options get a value
// from their label (industries store the label itself, as before); locked options
// stay; an option can only be removed once no lead uses it.
const saveLeadOptions = async (input = {}) => {
  const current = await getLeadOptions();
  const next = {};
  for (const [name, { field, locked }] of Object.entries(LISTS)) {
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
      if (!label || labels.has(label.toLowerCase())) continue;
      labels.add(label.toLowerCase());
      // known value: keep it (a rename); otherwise a new option
      let value = byValue.has(item?.value) ? item.value : name === "industries" ? label : slug(label);
      if (!byValue.has(item?.value)) {
        const base = value;
        for (let n = 2; list.some((o) => o.value === value) || byValue.has(value); n += 1) value = `${base}-${n}`;
      }
      list.push({ value, label });
    }
    const kept = new Set(list.map((o) => o.value));
    for (const value of locked) {
      if (!kept.has(value)) list.push(byValue.get(value) || LISTS[name].defaults.find((o) => o.value === value));
    }
    for (const removed of current[name].filter((o) => !kept.has(o.value) && !locked.includes(o.value))) {
      const used = await Lead.countDocuments({ [field]: removed.value });
      if (used) {
        throw new OptionsError(`"${removed.label}" is used by ${used} lead${used === 1 ? "" : "s"}; change those leads first`);
      }
    }
    next[name] = list;
  }
  await Settings.updateOne({ key: "main" }, { $set: { leadOptions: next } }, { upsert: true });
  return next;
};

// Message for a lead whose source or lost reason is not in the lists, or null
const checkLeadOptions = (lead, options) => {
  if (!options.sources.some((o) => o.value === lead.source)) return "Choose a lead source from the list";
  if (lead.lostReason && !options.lostReasons.some((o) => o.value === lead.lostReason)) {
    return "Choose a lost reason from the list";
  }
  return null;
};

module.exports = { LISTS, getLeadOptions, saveLeadOptions, checkLeadOptions, OptionsError };

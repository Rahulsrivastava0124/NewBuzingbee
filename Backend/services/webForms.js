// Website forms and APIs: what the client set up, the public page, and the lead made from what is sent.
const Lead = require("../models/Lead");
const { nextLeadId } = require("../models/Counter");
const { getLeadOptions, cleanCustom, OptionsError } = require("./leadOptions");
const { leadGiver } = require("./leadAssign");
const { tellNewLead } = require("./notices");
const { openLeadOf } = require("./enquiryToLead");
const { welcomeLead } = require("./whatsappSend");

// Every form asks these two; all else on it is the client's own (their lead fields and questions)
const BUILTIN = {
  name: { label: "Name", type: "text", required: true },
  phone: { label: "Mobile number", type: "phone", required: true },
};
const OWN_TYPES = ["text", "long", "select", "email", "number", "date"];
const FIXED = ["name", "phone"]; // a lead can't be without them
const slug = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const MAX_FIELDS = 20;
const LIMITS = { name: 60, title: 80, description: 300, button: 30, thanks: 200 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// choices as typed: one on each line or with commas between ("10,000" stays one)
const splitChoices = (list) => [...new Set(list.flatMap((o) => String(typeof o === "string" ? o : (o?.label ?? "")).split(/\n|(?<!\d),|,(?!\d)/)).map((o) => o.trim()).filter(Boolean))];
const live = (list) => (list || []).filter((x) => !x.archived);

// A lead field or product, as a choice to put on a form
const choicesOf = (options) => [
  ...Object.entries(BUILTIN).map(([ref, f]) => ({ ref, label: f.label, type: f.type })),
  ...live(options.fields).map((f) => ({ ref: `custom.${f.value}`, label: f.label, type: f.type === "dropdown" ? "select" : f.type === "url" ? "text" : f.type, ...(f.type === "dropdown" && { options: f.options }) })),
];

// The fields as they show now, with their types and choices. One whose lead field is gone is left out
const resolve = (form, options) => {
  const known = Object.fromEntries(choicesOf(options).map((c) => [c.ref, c]));
  const listOf = (f) => {
    const own = f.ref.startsWith("custom.") ? live(options.fields).find((x) => `custom.${x.value}` === f.ref)?.options : f.options;
    // their own are split again: some were saved with commas in one
    return (f.ref.startsWith("custom.") ? own || [] : splitChoices(own || [])).map((o) => ({ value: o, label: o }));
  };
  const saved = form.fields || [];
  const all = [...FIXED.filter((ref) => !saved.some((f) => f.ref === ref)).map((ref) => ({ ref, label: BUILTIN[ref].label })), ...saved];
  const taken = new Set();
  // the name an API sends it under
  const paramOf = (ref, label) => {
    let param = ref.startsWith("q_") ? slug(label) || ref : ref.replace("custom.", "");
    if (taken.has(param)) param = ref;
    taken.add(param);
    return param;
  };
  return all
    .map((f) => {
      const type = f.ref.startsWith("q_") ? f.type : known[f.ref]?.type;
      if (!type) return null;
      const list = type === "select" ? listOf(f) : undefined;
      if (list && !list.length) return null;
      return { ref: f.ref, param: paramOf(f.ref, f.label), label: f.label, type, required: FIXED.includes(f.ref) || Boolean(f.required), ...(list && { options: list }) };
    })
    .filter(Boolean);
};

// The setup as sent: { value }, or { error, fields } with everything that is wrong, by its place
const readForm = (input = {}, options = {}) => {
  const value = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, text(input[key], max)]));
  const wrong = {};
  const api = input.kind === "api";
  if (!value.name) wrong.name = `Give the ${api ? "API" : "form"} a name`;
  if (input.source === "") wrong.source = "Choose the lead source";
  if (!api && input.title !== undefined && !value.title) wrong.title = "Write the heading";
  const known = choicesOf(options).map((c) => c.ref);
  const seen = new Set();
  const asked = new Set();
  value.fields = [];
  for (const [i, f] of (Array.isArray(input.fields) ? input.fields : []).slice(0, MAX_FIELDS).entries()) {
    const own = /^q_[a-z0-9]{1,12}$/.test(f?.ref);
    if ((!own && !known.includes(f?.ref)) || seen.has(f.ref)) continue;
    seen.add(f.ref);
    const label = text(f.label, 60);
    if (!label) wrong[`fields.${i}`] = "Write the question";
    else if (asked.has(label.toLowerCase())) wrong[`fields.${i}`] = "This question is already there";
    asked.add(label.toLowerCase());
    const field = { ref: f.ref, label, required: FIXED.includes(f.ref) || Boolean(f.required) };
    if (own) {
      field.type = OWN_TYPES.includes(f.type) ? f.type : "text";
      if (field.type === "select") {
        field.options = splitChoices(Array.isArray(f.options) ? f.options : []).map((o) => o.slice(0, 60)).slice(0, 30);
        if (field.options.length < 2) wrong[`fields.${i}.choices`] = "Write at least 2 choices";
      }
    }
    value.fields.push(field);
  }
  const [error] = Object.values(wrong);
  if (error) return { error, fields: wrong };
  value.fields.unshift(...FIXED.filter((ref) => !seen.has(ref)).map((ref) => ({ ref, label: BUILTIN[ref].label, required: true })));
  value.button ||= "Send";
  value.thanks ||= "Thank you. We will call you soon.";
  value.color = /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : "#f5a623";
  value.on = input.on !== false;
  value.source = live(options.sources).some((x) => x.value === input.source) ? input.source : "website";
  value.industry = text(input.industry, 60);
  return { value };
};

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (form, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escape(form?.title || "Contact us")}</title><style>
body{margin:0;padding:16px;font:16px system-ui,-apple-system,sans-serif;color:#1c1917;background:transparent}
main{max-width:420px;margin:0 auto}h1{font-size:20px;font-weight:500;margin:0 0 16px}
label{display:block;margin:0 0 12px;font-size:14px}.about{margin:-8px 0 16px;color:#57534e;font-size:14px;white-space:pre-line}
input,select,textarea{box-sizing:border-box;width:100%;margin-top:4px;padding:10px 12px;font:16px inherit;border:1px solid #d6d3d1;border-radius:8px;background:#fff}
button{width:100%;padding:12px;border:0;border-radius:8px;font:500 16px system-ui,sans-serif;cursor:pointer;color:#1c1917;background:${form?.color || "#f5a623"}}
.trap{position:absolute;left:-9999px}.error{color:#b91c1c;font-size:14px;margin:0 0 12px}
</style></head><body><main>${body}</main></body></html>`;

const AUTOCOMPLETE = { name: "name", phone: "tel", email: "email" };
const INPUT = { phone: "tel", email: "email", number: "number", date: "date" };
const control = (f, value) => {
  const attrs = `name="${escape(f.ref)}"${f.required ? " required" : ""}`;
  if (f.type === "long") return `<textarea ${attrs} rows="3" maxlength="1000">${escape(value)}</textarea>`;
  if (f.type === "select")
    return `<select ${attrs}><option value="">Choose</option>${f.options.map((o) => `<option value="${escape(o.value)}"${value === o.value ? " selected" : ""}>${escape(o.label)}</option>`).join("")}</select>`;
  const auto = AUTOCOMPLETE[f.ref] ? ` autocomplete="${AUTOCOMPLETE[f.ref]}"` : "";
  const ten = f.ref === "phone" ? ' pattern="[0-9+\\(\\)\\- ]{10,20}" title="10 digit mobile number"' : "";
  return `<input ${attrs}${ten} type="${INPUT[f.type] || "text"}" value="${escape(value)}" maxlength="200"${auto}>`;
};
// fields: resolve()'s
const formHtml = (form, fields, values = {}, error = "") =>
  page(
    form,
    `${form.title ? `<h1>${escape(form.title)}</h1>` : ""}${form.description ? `<p class="about">${escape(form.description)}</p>` : ""}${error ? `<p class="error" role="alert">${escape(error)}</p>` : ""}<form method="post">
${fields.map((f) => `<label>${escape(f.label)}${f.required ? " *" : ""}${control(f, values[f.ref] || "")}</label>`).join("\n")}
<label class="trap" aria-hidden="true">Leave empty<input name="company_site" tabindex="-1" autocomplete="off"></label>
<button type="submit">${escape(form.button)}</button></form>`,
  );
const thanksHtml = (form) => page(form, `<h1>${escape(form.thanks)}</h1>`);
const goneHtml = () => page(null, "<h1>This form is not taking entries now.</h1>");

// What was sent, by a visitor (named by ref) or to an API (named by param): { values, custom, error, field }
const readEntry = (fields, leadFields, input = {}) => {
  const values = Object.fromEntries(
    fields.map((f) => {
      const v = input[f.param] ?? input[f.ref];
      return [f.ref, text(typeof v === "number" ? String(v) : v, f.type === "long" ? 1000 : 200)];
    }),
  );
  const no = (error, f) => ({ values, error, field: f?.param });
  for (const f of fields) {
    const v = values[f.ref];
    if (!v) {
      if (f.required) return no(`Please fill "${f.label}"`, f);
      continue;
    }
    if (f.type === "phone" && f.ref === "phone") {
      const digits = v.replace(/\D/g, "").length;
      if (digits < 10 || digits > 15) return no("Please write your 10 digit mobile number", f);
    }
    if (f.type === "email" && !EMAIL.test(v)) return no(`Please check "${f.label}"`, f);
    if (f.type === "select") {
      const choice = f.options.find((o) => [o.value, o.label].some((x) => x.toLowerCase() === v.toLowerCase()));
      if (!choice) return no(`Please choose "${f.label}" from its list`, f);
      values[f.ref] = choice.value;
    }
  }
  const asLead = Object.fromEntries(Object.entries(values).filter(([ref, v]) => ref.startsWith("custom.") && v).map(([ref, v]) => [ref.slice(7), v]));
  try {
    return { values, custom: cleanCustom(asLead, live(leadFields)) };
  } catch (error) {
    if (!(error instanceof OptionsError)) throw error;
    return no(error.message);
  }
};

// A form is open to anyone, and each welcome costs the client money and goes to whatever number was typed.
// ponytail: counted in memory, so a restart starts again and each server counts its own
const WELCOMES_A_DAY = 100;
const welcomed = new Map(); // form id -> { day, n }
const mayWelcome = (form) => {
  const day = new Date().toDateString();
  const used = welcomed.get(String(form._id));
  const now = { day, n: used?.day === day ? used.n + 1 : 1 };
  welcomed.set(String(form._id), now);
  return now.n <= WELCOMES_A_DAY;
};

// Inside the form's company. One open lead per person: filling in again is a note on it
const saveEntry = async (form, fields, { values, custom }) => {
  const at = new Date();
  const email = values[fields.find((f) => f.type === "email")?.ref] || "";
  const message = values[fields.find((f) => f.type === "long")?.ref] || "";
  const answers = fields.filter((f) => !FIXED.includes(f.ref) && values[f.ref]).map((f) => `${f.label}: ${f.options?.find((o) => o.value === values[f.ref])?.label || values[f.ref]}`);
  const api = form.kind === "api";
  const first = api ? `Came in through the API "${form.name}".` : `Filled in the website form "${form.name}".`;
  const activity = { type: "note", note: [first, ...answers].join("\n").slice(0, 4000), at, byName: api ? "API" : "Website form" };

  const known = await openLeadOf(values.phone);
  if (known) {
    await Lead.updateOne({ _id: known._id }, { $push: { activities: activity }, $set: { nextFollowUpAt: at } }); // back to the top of today's calls
    return { lead: known, repeat: true };
  }
  const options = await getLeadOptions();
  const owner = (await leadGiver(options.products))([]);
  const lead = new Lead({
    businessName: values.name,
    contactPerson: values.name,
    phone: values.phone,
    email,
    source: [form.source, "website", "other"].find((v) => options.sources.some((s) => s.value === v)),
    industry: form.industry || "",
    ...(owner && { owner }),
    temperature: "warm",
    mainProblem: message,
    custom,
    activities: [activity],
  });
  await lead.validate(); // reject before using up a lead number
  lead.leadId = await nextLeadId();
  await lead.save();
  tellNewLead(lead, api ? "your API" : "your website form");
  if (mayWelcome(form)) welcomeLead(lead);
  return { lead };
};

module.exports = { choicesOf, resolve, readForm, formHtml, thanksHtml, goneHtml, readEntry, saveEntry };

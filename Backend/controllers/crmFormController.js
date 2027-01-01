const crypto = require("crypto");
const mongoose = require("mongoose");
const WebForm = require("../models/WebForm");
const { choicesOf, resolve, readForm, formHtml, thanksHtml, goneHtml, readEntry, saveEntry } = require("../services/webForms");
const { getLeadOptions } = require("../services/leadOptions");
const { acrossCompanies, inCompany } = require("../utils/tenant");
const { ok, created, bad, notFound, fail } = require("../utils/respond");

const MAX_FORMS = 20;
const addressOf = (req, form) => `${req.protocol}://${req.get("host")}/api/${form.kind === "api" ? "inbound" : "forms"}/${form.key}`;
const out = (req, form, options) => ({
  id: String(form._id),
  kind: form.kind || "form",
  url: addressOf(req, form),
  fields: resolve(form, options),
  ...Object.fromEntries(["name", "source", "industry", "title", "description", "button", "thanks", "color", "on", "received", "lastAt"].map((k) => [k, form[k]])),
});

// GET /crm/forms — forms and APIs, and what can be chosen for one
const listForms = async (req, res) => {
  try {
    const [forms, options] = await Promise.all([WebForm.find().sort({ createdAt: -1 }).lean(), getLeadOptions()]);
    return ok(res, {
      forms: forms.map((f) => out(req, f, options)),
      choices: choicesOf(options),
      sources: options.sources.filter((s) => !s.archived).map(({ value, label }) => ({ value, label })),
      industries: options.industries.filter((i) => !i.archived).map((i) => i.label),
    });
  } catch (error) {
    return fail(res, "Failed to load the forms", error);
  }
};

// POST /crm/forms and PUT /crm/forms/:id { name, title, description, fields: [], button, thanks, color, on }
const createForm = async (req, res) => {
  try {
    const options = await getLeadOptions();
    const { value, error, fields } = readForm(req.body, options);
    if (error) return bad(res, error, fields);
    const kind = req.body?.kind === "api" ? "api" : "form";
    if ((await WebForm.countDocuments({ kind })) >= MAX_FORMS) return bad(res, `${MAX_FORMS} at most. Delete one first`);
    const form = await WebForm.create({ ...value, kind, key: crypto.randomBytes(12).toString("hex") });
    return created(res, { form: out(req, form, options) });
  } catch (error) {
    return fail(res, "Could not save the form", error);
  }
};
const updateForm = async (req, res) => {
  try {
    const options = await getLeadOptions();
    const { value, error, fields } = readForm(req.body, options);
    if (error) return bad(res, error, fields);
    const form = mongoose.isValidObjectId(req.params.id) && (await WebForm.findByIdAndUpdate(req.params.id, value, { returnDocument: "after" }));
    return form ? ok(res, { form: out(req, form, options) }) : notFound(res, "Form");
  } catch (error) {
    return fail(res, "Could not save the form", error);
  }
};
const deleteForm = async (req, res) => {
  try {
    const gone = mongoose.isValidObjectId(req.params.id) && (await WebForm.findByIdAndDelete(req.params.id));
    return gone ? ok(res) : notFound(res, "Form");
  } catch (error) {
    return fail(res, "Could not delete the form", error);
  }
};

// ---- the public page, for anyone with the form's address (routes/formRoutes.js)

// It is shown inside other people's websites, so the usual "no frames" guard is off for it alone
const send = (res, status, html) => {
  res.removeHeader("X-Frame-Options");
  res.set({ "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors *", "Cache-Control": "no-store" });
  return res.status(status).type("html").send(html);
};
const answer = (res, status, message, more) => res.status(status).json({ success: status < 300, message, ...more });
const open = (kind, run) => async (req, res) => {
  const no = (status, message) => (kind === "api" ? answer(res, status, message) : send(res, status, goneHtml()));
  try {
    const found = /^[0-9a-f]{24}$/.test(req.params.key) && (await acrossCompanies(() => WebForm.findOne({ key: req.params.key, on: true }).lean()));
    if (!found || (found.kind || "form") !== kind) return no(404, "This address is not taking entries");
    return await inCompany(found.company, () => run(req, res, found));
  } catch (error) {
    console.error(`[${kind}]`, error.message);
    return no(500, "Could not save it. Please try again");
  }
};
// Reads what was sent and makes the lead: { fields, entry, saved }
const take = async (form, body) => {
  const options = await getLeadOptions();
  const fields = resolve(form, options);
  const entry = readEntry(fields, options.fields, body);
  if (entry.error) return { fields, entry };
  const saved = await saveEntry(form, fields, entry);
  await WebForm.updateOne({ _id: form._id }, { $inc: { received: 1 }, $set: { lastAt: new Date() } });
  return { fields, entry, saved };
};
// GET /forms/:key
const showForm = open("form", async (_req, res, form) => send(res, 200, formHtml(form, resolve(form, await getLeadOptions()))));
// POST /forms/:key
const takeForm = open("form", async (req, res, form) => {
  if (req.body?.company_site) return send(res, 200, thanksHtml(form)); // a bot filled the hidden box
  const { fields, entry } = await take(form, req.body);
  if (entry.error) return send(res, 400, formHtml(form, fields, entry.values, entry.error));
  return send(res, 200, thanksHtml(form));
});
// POST /inbound/:key — from their server or a tool, as JSON or form fields
const takeApi = open("api", async (req, res, form) => {
  const { entry, saved } = await take(form, req.body);
  if (entry.error) return answer(res, 400, entry.error, { field: entry.field });
  return answer(res, saved.repeat ? 200 : 201, saved.repeat ? "Added to the open lead of this number" : "Lead added", { leadId: saved.lead.leadId });
});

module.exports = { listForms, createForm, updateForm, deleteForm, showForm, takeForm, takeApi };

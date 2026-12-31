// Leads from a client's Facebook and Instagram ads (Meta "lead ads": the form opens inside the ad).
// Meta only tells the number of a new lead; what was filled in is read with the Page's own key.
const Admin = require("../models/Admin");
const FacebookLead = require("../models/FacebookLead");
const FacebookPage = require("../models/FacebookPage");
const Lead = require("../models/Lead");
const { nextLeadId } = require("../models/Counter");
const { openLeadOf } = require("./enquiryToLead");
const { leadGiver } = require("./leadAssign");
const { getLeadOptions, saveLeadOptions, cleanCustom, OptionsError } = require("./leadOptions");
const { notifyInBackground } = require("./pushService");
const { setup, graph, graphAll } = require("./whatsappCloud");
const { KEY_IS_DEAD, isId, tokenOf, welcomeLead } = require("./whatsappSend");
const { inCompany, acrossCompanies } = require("../utils/tenant");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");

const FIELDS = "id,created_time,form_id,field_data";
const SOURCE = "Facebook ads";
const MINUTE = 60000;
const HOUR = 60 * MINUTE;

// Worth asking again in a while: no answer, or Meta is busy. Anything else will not change by itself
const willPass = (error) => error.meta && (!error.code || [1, 2, 4, 17, 32, 613].includes(error.code));

// The lead source of these leads, added to the client's list the first time
const adsSource = async () => {
  const find = (list) => list.find((s) => s.label.toLowerCase() === SOURCE.toLowerCase())?.value;
  const { sources } = await getLeadOptions();
  if (find(sources)) return find(sources);
  try {
    return find((await saveLeadOptions({ sources: [...sources, { label: SOURCE }] })).sources);
  } catch (error) {
    if (error instanceof OptionsError) return "other"; // their list is full
    throw error;
  }
};

const words = (key) => String(key).replace(/_/g, " ").trim();
const same = (a, b) => String(a).toLowerCase().replace(/[?*:\s]+$/, "").trim() === String(b).toLowerCase().replace(/[?*:\s]+$/, "").trim();

// Meta's answers with the form's own questions: [{ key, type, label, value }]
const readAnswers = (fieldData, questions = []) =>
  (Array.isArray(fieldData) ? fieldData : [])
    .map(({ name, values }) => {
      const q = questions.find((x) => x.key === name);
      const said = (v) => q?.options?.find((o) => o.key === v)?.value ?? v;
      return { key: String(name || ""), type: q?.type || "", label: q?.label || words(name), value: (values || []).map(said).join(", ").trim().slice(0, 500) };
    })
    .filter((a) => a.value);

const ownerId = async () => (await Admin.findOne({ isOwner: true }).select("_id").lean())?._id;

// Who it is, out of the answers; `rest` are the client's own questions
const readPerson = (answers) => {
  const used = new Set();
  const take = (types, keys) => {
    const a = answers.find((x) => types.includes(x.type) || keys.includes(x.key.toLowerCase()));
    if (a) used.add(a);
    return a?.value || "";
  };
  const first = take(["FIRST_NAME"], ["first_name"]);
  const last = take(["LAST_NAME"], ["last_name"]);
  const name = take(["FULL_NAME"], ["full_name", "name"]) || [first, last].filter(Boolean).join(" ");
  const company = take(["COMPANY_NAME"], ["company_name"]);
  const email = take(["EMAIL", "WORK_EMAIL"], ["email", "work_email"]);
  const digits = (v) => v.replace(/\D/g, "").length;
  let phone = take(["PHONE", "WORK_PHONE_NUMBER"], ["phone_number", "phone", "work_phone_number"]);
  if (digits(phone) < 8) {
    // asked as a question of their own: "WhatsApp number"
    const own = answers.find((a) => /phone|mobile|whatsapp/i.test(`${a.key} ${a.label}`) && digits(a.value) >= 10 && digits(a.value) <= 15);
    phone = own?.value || "";
    if (own) used.add(own);
  }
  const mobile = normalizeIndianMobile(phone);
  return {
    businessName: (company || name || email || phone || "Facebook lead").slice(0, 200),
    contactPerson: name.slice(0, 200),
    email: email.slice(0, 200),
    phone: mobile ? `+91 ${mobile}` : phone.slice(0, 30),
    rest: answers.filter((a) => !used.has(a)),
  };
};

// One of Meta's leads, as a lead here; or a note on the open lead the person already has
const makeLead = async (page, got, at) => {
  const token = tokenOf(page);
  // only words around it: without them the lead still comes
  const extra = (path, fields) => (isId(path) ? graph(path, { token, params: { fields } }).catch(() => ({})) : {});
  const [form, ad] = await Promise.all([extra(got.form_id, "name,questions"), extra(got.id, "platform,campaign_name")]);
  const { rest, ...person } = readPerson(readAnswers(got.field_data, form.questions));
  const note = [
    `Filled in the ${ad.platform === "ig" ? "Instagram" : "Facebook"} form${form.name ? ` "${form.name}"` : ""}.${ad.campaign_name ? ` Campaign: ${ad.campaign_name}.` : ""}`,
    ...rest.map((a) => `${a.label}: ${a.value}`),
  ].join("\n").slice(0, 4000);
  const activity = { type: "note", note, at, byName: "Facebook" };

  const known = await openLeadOf(person.phone);
  if (known) {
    const answered = known.lastContactAt && known.lastContactAt >= at;
    await Lead.updateOne({ _id: known._id }, { $push: { activities: activity }, ...(!answered && { $set: { nextFollowUpAt: new Date() } }) }); // back to the top of today's calls
    return known;
  }

  const options = await getLeadOptions();
  // a question named like one of the client's own fields fills it, when the answer fits
  let custom = {};
  for (const f of options.fields.filter((x) => !x.archived)) {
    const a = rest.find((x) => same(x.label, f.label));
    if (!a) continue;
    try {
      custom = cleanCustom({ [f.value]: a.value }, [f], custom);
    } catch (error) {
      if (!(error instanceof OptionsError)) throw error; // it stays in the note
    }
  }
  const asked = options.products.find((p) => !p.archived && rest.some((a) => same(a.value, p.label)))?.value;
  const service = asked || (options.products.some((p) => p.value === page.service) ? page.service : "");
  const services = service ? [service] : [];
  const owner = (await leadGiver(options.products))(services);

  const lead = new Lead({
    ...person,
    source: options.sources.some((s) => s.value === page.source) ? page.source : "other",
    services,
    ...(owner && { owner }),
    temperature: "warm",
    custom,
    activities: [activity],
    createdAt: at,
  });
  await lead.validate(); // reject before using up a lead number
  lead.leadId = await nextLeadId();
  await lead.save();
  // nobody's yet: the client's owner is told, to give it to someone
  const tell = owner || (await ownerId());
  if (tell) notifyInBackground(tell, { title: owner ? "New lead assigned" : "New lead from Facebook", body: `${lead.businessName} (${lead.leadId})`, data: { type: "lead", leadId: lead._id } });
  welcomeLead(lead);
  return lead;
};

// Once each, however often and from wherever it comes
const saveLead = async (page, got) => {
  const now = new Date();
  let claim;
  try {
    // free, or left half made more than a minute ago
    claim = await FacebookLead.findOneAndUpdate(
      { leadgenId: String(got.id), lead: null, takenAt: { $lt: new Date(now - MINUTE) } },
      { $set: { takenAt: now, page: page._id } },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if (error.code === 11000) return;
    throw error;
  }
  try {
    const said = new Date(got.created_time);
    const lead = await makeLead(page, got, Number.isNaN(said.getTime()) ? now : said);
    await FacebookLead.updateOne({ _id: claim._id }, { $set: { lead: lead._id } });
  } catch (error) {
    await FacebookLead.deleteOne({ _id: claim._id });
    throw error;
  }
};

// What Meta said no with, kept on the Page; the owner is told once. Its leads are looked for again from `seenTo`
const keepProblem = async (page, error) => {
  const before = await FacebookPage.findOneAndUpdate(
    { _id: page._id },
    { $set: { problem: error.message, ...(error.code === KEY_IS_DEAD && { lost: true }) } },
    { returnDocument: "before" },
  );
  if (before && !before.problem) notifyInBackground(await ownerId(), { title: "Facebook leads have stopped", body: `Open Facebook leads in the CRM to fix ${page.name}`, data: { type: "leadAds" } });
};

// Meta tells us about this Page's leads from now on
const listen = (page) => graph(`${page.pageId}/subscribed_apps`, { method: "POST", token: tokenOf(page), params: { subscribed_fields: "leadgen" } });

// Is it still open to us? A client can take the app off on Meta's side, and nothing tells us then
const look = async (page) => {
  try {
    const { data = [] } = await graph(`${page.pageId}/subscribed_apps`, { token: tokenOf(page) });
    if (!data.some((app) => String(app.id) === setup().appId)) await listen(page);
    return true;
  } catch (error) {
    if (!error.meta) throw error;
    await keepProblem(page, error);
    return false;
  }
};

// A lead Meta told us about. Throws only what is worth Meta telling us again
const takeLead = async (page, leadgenId) => {
  if (!isId(leadgenId) || (await FacebookLead.exists({ leadgenId, lead: { $ne: null } }))) return;
  try {
    const got = await graph(leadgenId, { token: tokenOf(page), params: { fields: FIELDS } });
    await saveLead(page, { ...got, id: leadgenId });
    // while something is missing, `seenTo` waits for it
    await FacebookPage.updateOne({ _id: page._id, problem: "" }, { $max: { seenTo: new Date(got.created_time || Date.now()) } });
  } catch (error) {
    if (!error.meta || willPass(error)) throw error;
    await keepProblem(page, error);
  }
};

// Everything the Page's forms got since `seenTo` (an hour earlier, to be safe): after joining again,
// or after Meta said no
// ponytail: one form after another; side by side if a client has very many forms
const catchUp = async (page) => {
  const started = new Date();
  const token = tokenOf(page);
  const since = Math.floor(new Date(page.seenTo).getTime() / 1000) - 3600;
  try {
    for (const form of await graphAll(`${page.pageId}/leadgen_forms`, { token, params: { fields: "id" } })) {
      if (!isId(form.id)) continue;
      const filtering = JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: since }]);
      for (const got of await graphAll(`${form.id}/leads`, { token, params: { fields: FIELDS, filtering } })) if (isId(got.id)) await saveLead(page, got);
    }
    // not when Meta said no to another one meanwhile: that one is still to be found
    await FacebookPage.updateOne({ _id: page._id, problem: page.problem }, { $set: { problem: "", seenTo: started } });
  } catch (error) {
    if (!error.meta) throw error;
    await keepProblem(page, error);
  }
};

// Every minute (index.js): the next Page whose turn it is, once a day, or every hour while something
// is wrong. Is it still ours, and is every lead here?
// ponytail: one Page a minute, enough for 1,400 of them; take more at a time past that
const checkPages = async (now = new Date()) => {
  if (!setup().secret) return;
  const before = (hours) => ({ $lt: new Date(now - hours * HOUR) });
  const page = await acrossCompanies(() =>
    FacebookPage.findOneAndUpdate({ lost: false, $or: [{ checkedAt: before(24) }, { problem: { $ne: "" }, checkedAt: before(1) }] }, { $set: { checkedAt: now } }),
  );
  if (page) await inCompany(page.company, async () => (await look(page)) && catchUp(page));
};

module.exports = { adsSource, readAnswers, readPerson, takeLead, catchUp, keepProblem, listen, look, checkPages };

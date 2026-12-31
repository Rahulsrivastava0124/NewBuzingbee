// Sending from a client's own number: by hand (controllers/crmWhatsappController.js), and by itself
// to someone who has just become a lead.
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { hasFeature } = require("./crmPlans");
const { getLeadOptions } = require("./leadOptions");
const { graph, graphAll } = require("./whatsappCloud");
const { fillTemplate, view } = require("./whatsappTemplates");
const { decrypt } = require("../utils/secretBox");
const { inCompany } = require("../utils/tenant");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");

const FIELDS = "name,language,status,category,components,parameter_format,rejected_reason";
const KEY_IS_DEAD = 190; // Meta's code for a key that ended or was taken back
const isId = (v) => typeof v === "string" && /^\d{5,30}$/.test(v); // Meta's ids; they go into an address, so nothing else may
const tokenOf = (account) => decrypt(account.tokenEncrypted);

const templatesOf = (account) => graphAll(`${account.wabaId}/message_templates`, { token: tokenOf(account), params: { fields: FIELDS } });
// The template, only if it is on this company's own account
const findTemplate = async (account, id) => (isId(id) && (await templatesOf(account)).find((t) => t.id === id)) || null;

// "98765 43210" or "+971 50 123 4567" as Meta takes it, or null
const toWhatsApp = (value) => {
  const mobile = normalizeIndianMobile(value);
  if (mobile) return `91${mobile}`;
  const plain = String(value || "").replace(/[\s()-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(plain) ? plain.slice(1) : null;
};

// values: { header: { "1": "" }, body: { "1": "Asha" } }. Gives { id, text }, or { error } for a blank left empty
const sendTemplate = async (account, { template, phone, values, byName, auto = false, campaign = null }) => {
  const { template: filled, text, error } = fillTemplate(template, values);
  if (error) return { error };
  return { id: await send(account, phone, { type: "template", template: filled }, { text, template: template.name, byName, auto, campaign }), text };
};

const DAY = 86400000;
// Meta lets a business write in its own words only for 24 hours after the customer last wrote, and
// only from the number they wrote to. Gives that number, and when it ends (null: not now)
const talkWith = async (phone) => {
  const last = await WhatsAppMessage.findOne({ phone, direction: "in" }).sort({ at: -1 }).select("at number").lean();
  const account = last?.number ? await WhatsAppAccount.findOne({ phoneNumberId: last.number }) : await WhatsAppAccount.mainAccount();
  const until = last && new Date(last.at.getTime() + DAY);
  return { account, until: account?.ready && !account.lost && until > new Date() ? until : null };
};
const sendText = async ({ account, until }, { phone, text, byName }) => {
  if (!until) return { error: account?.ready && !account.lost ? "It is over 24 hours since they last wrote. Send a template instead." : "They wrote to a number that is no longer connected. Send a template instead." };
  return { id: await send(account, phone, { type: "text", text: { body: text } }, { text, byName }) };
};

// Sent, and kept with what the CRM knows of it. phone can be Meta's id of someone who hides their number
const send = async (account, phone, message, saved) => {
  const sent = await graph(`${account.phoneNumberId}/messages`, {
    method: "POST",
    token: tokenOf(account),
    body: { messaging_product: "whatsapp", recipient_type: "individual", [/^\d+$/.test(phone) ? "to" : "recipient"]: phone, ...message },
  });
  const id = sent.messages?.[0]?.id;
  // its first webhook can be here before this is
  if (id) {
    await WhatsAppMessage.updateOne(
      { wamid: id },
      { $set: { phone, number: account.phoneNumberId, ...saved }, $setOnInsert: { direction: "out", status: "sent", at: new Date() } },
      { upsert: true },
    ).catch((e) => console.error("[whatsapp] sent, but not saved to the list:", e.message)); // it went: don't invite a second one
  }
  return id;
};

// ---- the message a new lead gets by itself (WhatsAppAccount.welcome) ----

const FROM = ["name", "product", "person", "text"]; // what goes in a blank: of the lead, or the same words for all
const APP = { value: "app", label: "Added in the phone app" };
const sourceOf = (lead) => (["call", "field"].includes(lead.source) ? APP.value : lead.source); // the app's own two are on no list
const welcomeSources = async () => [...(await getLeadOptions()).sources.map(({ value, label }) => ({ value, label })), APP];

// The form, checked against the template as Meta has it: { value } or { error, fields }
const readWelcome = async (account, input = {}) => {
  const template = await findTemplate(account, input.templateId);
  if (!template) return { error: "Choose a template", fields: { templateId: "Choose a template" } };
  const { cannotSend, headerVars, bodyVars } = view(template);
  if (cannotSend) return { error: cannotSend, fields: { templateId: cannotSend } };
  const known = (await welcomeSources()).map((s) => s.value);
  const sources = known.filter((v) => Array.isArray(input.sources) && input.sources.includes(v));
  if (!sources.length) return { error: "Choose which leads get it", fields: { sources: "Choose which leads get it" } };

  const { fills, fields } = readFills(input.fills, { headerVars, bodyVars });
  if (fields) return { error: Object.values(fields)[0], fields };
  return { value: { on: true, templateId: template.id, sources, fills, problem: "" } };
};

// What goes in each blank: { fills }, with { fields: { "body.1": "what is wrong" } } when it can't be sent like that
const readFills = (input, { headerVars, bodyVars }) => {
  const given = Array.isArray(input) ? input : [];
  const fields = {};
  const fills = [...headerVars.map((name) => ["header", name]), ...bodyVars.map((name) => ["body", name])].map(([part, name]) => {
    const fill = given.find((f) => f?.part === part && f?.name === name);
    const text = typeof fill?.text === "string" ? fill.text.trim().replace(/\s+/g, " ") : "";
    // a lead can be without a product or a person: those need words of their own
    if (!FROM.includes(fill?.from)) fields[`${part}.${name}`] = "Choose what goes here";
    else if (!text) fields[`${part}.${name}`] = "Write this too";
    else if (text.length > 200) fields[`${part}.${name}`] = "200 letters at most";
    return { part, name, from: FROM.includes(fill?.from) ? fill.from : "", text: text.slice(0, 200) };
  });
  return { fills, ...(Object.keys(fields).length && { fields }) };
};

const valuesFor = async (lead, fills) => {
  const uses = (from) => fills.some((f) => f.from === from);
  const name = lead.contactPerson || lead.businessName;
  const of = {
    name: /\p{L}/u.test(name) ? name : "", // a lead made from a call is called by its number
    product: uses("product") && (await getLeadOptions()).products.find((p) => p.value === lead.services[0])?.label,
    person: uses("person") && lead.owner && (await Admin.findById(lead.owner).select("username").lean())?.username,
  };
  const values = { header: {}, body: {} };
  for (const f of fills) values[f.part][f.name] = of[f.from] || f.text;
  return values;
};

const HOUR = 3600000;
const noteOn = (lead, note) => Lead.updateOne({ _id: lead._id }, { $push: { activities: { type: "note", note, at: new Date(), byName: "WhatsApp" } } });

const welcome = async (lead) => {
  const account = await WhatsAppAccount.mainAccount();
  if (!account?.welcome.on || !account.ready || account.lost || !account.welcome.sources.includes(sourceOf(lead))) return;
  if (!hasFeature((await Company.findById(lead.company).select("plan").lean())?.plan, "Automation")) return;
  // only someone who is new now: not one brought in from before, closed, or asked to be left alone
  if (Lead.isClosed(lead) || Date.now() - new Date(lead.createdAt) > HOUR) return;
  const phone = toWhatsApp(lead.phone);
  if (!phone) return;
  // once for each person: not for a second lead of someone already here
  if (await WhatsAppMessage.exists({ phone, auto: true })) return;
  const sameNumber = new RegExp(`${phone.slice(-10).split("").join("\\D*")}\\D*$`);
  if (await Lead.exists({ _id: { $ne: lead._id }, phone: sameNumber, createdAt: { $lt: lead.createdAt } })) return;

  let problem = "";
  try {
    const template = await findTemplate(account, account.welcome.templateId);
    const sent = template
      ? await sendTemplate(account, { template, phone, values: await valuesFor(lead, account.welcome.fills), byName: "Automatic", auto: true })
      : { error: "Its template is no longer there" };
    if (sent.error) problem = sent.error;
    else await noteOn(lead, `WhatsApp message sent automatically: ${sent.text}`);
  } catch (error) {
    if (!error.meta) throw error;
    problem = error.message;
    if (error.code === KEY_IS_DEAD) await WhatsAppAccount.updateMany({ wabaId: account.wabaId }, { $set: { lost: true } });
  }
  // ponytail: tried once. A second try after a slow answer could send it twice; the note asks a person instead
  if (problem) await noteOn(lead, `The automatic WhatsApp message was not sent: ${problem}`);
  if (problem !== account.welcome.problem) await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { "welcome.problem": problem } });
};

// Call it once a lead is saved. Not to be waited for, and never fails the lead
const welcomeLead = async (lead) => {
  if (!lead) return;
  try {
    await inCompany(lead.company, () => welcome(lead));
  } catch (error) {
    console.error("[whatsapp] could not write to a new lead:", error.message);
  }
};

module.exports = { KEY_IS_DEAD, isId, tokenOf, templatesOf, findTemplate, toWhatsApp, sendTemplate, sendText, talkWith, welcomeSources, readFills, valuesFor, readWelcome, welcomeLead };

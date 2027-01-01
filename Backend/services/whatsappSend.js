// Sending from a client's own number (and the photos and files of a chat): by hand (controllers/crmWhatsappController.js), and by itself
// to someone who has just become a lead, or whose follow-up is due.
const Admin = require("../models/Admin");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { hasFeature } = require("./crmPlans");
const { getLeadOptions } = require("./leadOptions");
const { graph, graphAll } = require("./whatsappCloud");
const { fillTemplate, mediasOf, view } = require("./whatsappTemplates");
const { stopped } = require("./whatsappOffers");
const { istClock } = require("./followUpDigest")._internals;
const { decrypt } = require("../utils/secretBox");
const { currentCompany, inCompany, acrossCompanies } = require("../utils/tenant");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");

const storage = require("./storageService");
const crypto = require("crypto");

const FIELDS = "name,language,status,category,components,parameter_format,message_send_ttl_seconds,rejected_reason,quality_score";
const KEY_IS_DEAD = 190; // Meta's code for a key that ended or was taken back
const isId = (v) => typeof v === "string" && /^\d{5,30}$/.test(v); // Meta's ids; they go into an address, so nothing else may
const DAY = 86400000;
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

// The photos, videos or PDF of a template, as ids this number can send: taken from Meta, which keeps
// them with the template, and given back. Kept for a day, so a campaign does it once. [] without any
// ponytail: in memory, so each server and each restart does it again; save the ids if that gets slow
const files = new Map();
const META_FILES = /(^|\.)(whatsapp\.net|fbcdn\.net|fbsbx\.com)$/;
const FILE_MAX = 100 * 1024 * 1024; // Meta's own most, for a PDF
const filesFor = async (account, template) => {
  const now = Date.now();
  for (const [key, kept] of files) if (kept.until < now) files.delete(key);
  const ids = [];
  // one after the other: a carousel can have ten, and they are held in memory
  for (const { url } of mediasOf(template)) {
    const key = [account.phoneNumberId, template.id, url.split("?")[0]].join(" "); // what is after ? changes each time
    if (!files.has(key)) files.set(key, { until: now + DAY, id: takeFile(account, url) });
    try {
      ids.push(await files.get(key).id);
    } catch (error) {
      files.delete(key);
      throw error;
    }
  }
  return ids;
};
// A file Meta keeps, with a template or from a chat (that one needs the key): { buffer, mimetype, size }
const readFile = async (address, token, what = "of this template") => {
  const no = () => Object.assign(new Error(`The photo or file ${what} could not be read from Meta. Please try again.`), { meta: true });
  const url = URL.canParse(address) ? new URL(address) : null;
  if (url?.protocol !== "https:" || !META_FILES.test(url.hostname)) throw no();
  try {
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(60000), redirect: "error" });
    if (!res.ok || Number(res.headers.get("content-length")) > FILE_MAX) throw no();
    const buffer = Buffer.from(await res.arrayBuffer());
    return { buffer, mimetype: (res.headers.get("content-type") || "").split(";")[0], size: buffer.length };
  } catch {
    throw no();
  }
};
const takeFile = async (account, address) => {
  const { buffer, mimetype: type } = await readFile(address);
  return giveFile(account, buffer, type);
};
// To Meta, for this number to send: its id there
const giveFile = async (account, buffer, type) => {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", type);
  form.append("file", new Blob([buffer], { type }), `file.${type.split("/")[1]}`);
  return (await graph(`${account.phoneNumberId}/media`, { method: "POST", token: tokenOf(account), form })).id;
};

// values: { header: { "1": "" }, body: { "1": "Asha" } }. Gives { id, text }, or { error } for a blank left empty
const sendTemplate = async (account, { template, phone, values, byName, auto = false, follow = false, campaign = null }) => {
  const { error } = fillTemplate(template, values);
  if (error) return { error };
  const { template: filled, text } = fillTemplate(template, values, await filesFor(account, template));
  return { id: await send(account, phone, { type: "template", template: filled }, { text, template: template.name, byName, auto, follow, campaign }), text };
};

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

// The same with answers to press: up to 3 are buttons, more are a list behind one button (Meta's limits)
const sendChoices = async ({ account, until }, { phone, text, options, byName }) => {
  if (!until) return sendText({ account, until }, {}); // the same reason
  const rows = options.map((title, i) => ({ id: `option-${i + 1}`, title }));
  const interactive =
    options.length <= 3
      ? { type: "button", body: { text }, action: { buttons: rows.map((reply) => ({ type: "reply", reply })) } }
      : { type: "list", body: { text }, action: { button: "Choose", sections: [{ rows }] } };
  return { id: await send(account, phone, { type: "interactive", interactive }, { text, options, byName }) };
};

// ---- photos and files in a chat ----

const CHAT_FILE_MAX = 16 * 1024 * 1024;
// Our copy, as Meta keeps a file only for some days. "" when there is nowhere to keep it
const keepFile = async (buffer, type) => {
  if (!storage.isR2Configured()) return "";
  const key = `whatsapp/${currentCompany()}/${crypto.randomUUID()}`;
  try {
    await storage.savePrivateFile(key, buffer, type);
    return key;
  } catch (error) {
    console.error("[whatsapp] file not kept:", error.message);
    return "";
  }
};
// The bytes of a message's file: our copy, else fetched from Meta and kept
const fileOf = async (message) => {
  const { key, mediaId, mime } = message.file;
  if (key) return storage.readPrivateFile(key);
  const account = (await WhatsAppAccount.findOne({ phoneNumberId: message.number })) || (await WhatsAppAccount.mainAccount());
  if (!account || !isId(mediaId)) throw Object.assign(new Error("This file can't be fetched any more"), { meta: true });
  const token = tokenOf(account);
  const info = await graph(mediaId, { token });
  if (Number(info.file_size) > CHAT_FILE_MAX) throw Object.assign(new Error("This file is over 16 MB. Open it on the phone."), { meta: true });
  const { buffer } = await readFile(info.url, token, "of this message");
  const kept = await keepFile(buffer, mime);
  if (kept) await WhatsAppMessage.updateOne({ _id: message._id }, { $set: { "file.key": kept } });
  return buffer;
};

// A photo or PDF in our own words' 24 hours. file: { buffer, mimetype, originalname }
const sendFile = async ({ account, until }, { phone, file, caption, byName }) => {
  if (!until) return sendText({ account, until }, {}); // the same reason
  const type = file.mimetype === "application/pdf" ? "document" : "image";
  const name = String(file.originalname || "").slice(0, 200) || (type === "document" ? "file.pdf" : "photo.jpg");
  const mediaId = await giveFile(account, file.buffer, file.mimetype);
  const key = await keepFile(file.buffer, file.mimetype);
  const message = { type, [type]: { id: mediaId, ...(caption && { caption }), ...(type === "document" && { filename: name }) } };
  return { id: await send(account, phone, message, { text: `[${type}] ${caption}`.trim(), byName, file: { mediaId, mime: file.mimetype, name, key } }) };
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
  const { cannotSendAlone, headerVars, bodyVars } = view(template);
  if (cannotSendAlone) return { error: cannotSendAlone, fields: { templateId: cannotSendAlone } };
  const known = (await welcomeSources()).map((s) => s.value);
  const sources = known.filter((v) => Array.isArray(input.sources) && input.sources.includes(v));
  if (!sources.length) return { error: "Choose which leads get it", fields: { sources: "Choose which leads get it" } };

  const { fills, fields } = readFills(input.fills, { headerVars, bodyVars });
  if (fields) return { error: Object.values(fields)[0], fields };
  return { value: { on: true, templateId: template.id, sources, fills, problem: "" } };
};

// The same for the follow-up message. A reminder of their own enquiry only: offers have their own rules (campaigns)
const readFollowUp = async (account, input = {}) => {
  const template = await findTemplate(account, input.templateId);
  if (!template) return { error: "Choose a template", fields: { templateId: "Choose a template" } };
  const { cannotSendAlone, category, headerVars, bodyVars } = view(template);
  const no = cannotSendAlone || (category !== "UTILITY" && "Only a Utility template can go as a follow-up");
  if (no) return { error: no, fields: { templateId: no } };
  const { fills, fields } = readFills(input.fills, { headerVars, bodyVars });
  if (fields) return { error: Object.values(fields)[0], fields };
  return { value: { on: true, templateId: template.id, fills, problem: "" } };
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

  await sendBySelf(account, "welcome", lead, phone, { auto: true });
};

// One of the two messages that go by themselves: noted on the lead, and why not when it didn't
const sendBySelf = async (account, which, lead, phone, mark) => {
  const setting = account[which];
  let problem = "";
  try {
    const template = await findTemplate(account, setting.templateId);
    const sent = template
      ? await sendTemplate(account, { template, phone, values: await valuesFor(lead, setting.fills), byName: "Automatic", ...mark })
      : { error: "Its template is no longer there" };
    if (sent.error) problem = sent.error;
    else await noteOn(lead, `WhatsApp ${mark.follow ? "follow-up " : ""}message sent automatically: ${sent.text}`);
  } catch (error) {
    if (!error.meta) throw error;
    problem = error.message;
    if (error.code === KEY_IS_DEAD) await WhatsAppAccount.updateMany({ wabaId: account.wabaId }, { $set: { lost: true } });
  }
  // ponytail: tried once. A second try after a slow answer could send it twice; the note asks a person instead
  if (problem) await noteOn(lead, `The automatic WhatsApp message was not sent: ${problem}`);
  if (problem !== setting.problem) await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { [`${which}.problem`]: problem } });
};

// ---- the message a lead gets when its follow-up is due (WhatsAppAccount.followUp) ----

const followUps = async (company, now) => {
  const account = await WhatsAppAccount.mainAccount();
  if (!account?.followUp?.on || !account.ready || account.lost) return;
  if (!hasFeature((await Company.findById(company).select("plan").lean())?.plan, "Automation")) return;
  // due in the last day, not from before it was on. Every new lead is "due" at once: that is no follow-up
  const due = await Lead.find({
    nextFollowUpAt: { $gt: new Date(Math.max(now - DAY, account.followUp.since || now)), $lte: now },
    doNotContact: { $ne: true },
    $expr: { $and: [{ $ne: ["$followUpSentFor", "$nextFollowUpAt"] }, { $gt: [{ $subtract: ["$nextFollowUpAt", "$createdAt"] }, HOUR] }] },
  })
    .sort({ nextFollowUpAt: 1 })
    .limit(50) // the rest next minute
    .lean();
  for (const lead of due) {
    // marked first, so two servers never both send it
    const mine = await Lead.updateOne({ _id: lead._id, followUpSentFor: { $ne: lead.nextFollowUpAt } }, { $set: { followUpSentFor: lead.nextFollowUpAt } }, { timestamps: false });
    const phone = toWhatsApp(lead.phone);
    if (!mine.modifiedCount || Lead.isClosed(lead) || !phone || (await stopped(phone)).has(phone)) continue;
    if (await WhatsAppMessage.exists({ phone, follow: true, at: { $gt: new Date(now - DAY) } })) continue; // one a day
    await sendBySelf(account, "followUp", lead, phone, { follow: true });
  }
};

// Every minute (index.js), 9 am to 8 pm India time
const runFollowUps = async (now = new Date()) => {
  const { minutes } = istClock(now);
  if (minutes < 9 * 60 || minutes >= 20 * 60) return;
  const on = await acrossCompanies(() => WhatsAppAccount.find({ "followUp.on": true }).select("company").lean());
  for (const company of new Set(on.map((a) => String(a.company)))) {
    await inCompany(company, () => followUps(company, now)).catch((error) => console.error("[whatsapp] follow-ups:", error.message));
  }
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

module.exports = { KEY_IS_DEAD, isId, tokenOf, templatesOf, findTemplate, toWhatsApp, readFile, filesFor, sendTemplate, sendText, talkWith, welcomeSources, readFills, valuesFor, readWelcome, readFollowUp, welcomeLead, runFollowUps, fileOf, sendFile, sendChoices };

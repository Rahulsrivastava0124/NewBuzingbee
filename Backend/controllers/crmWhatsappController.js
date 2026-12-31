// The CRM, WhatsApp: a client joins their own number through Meta's window (Embedded Signup v4),
// makes templates, sends them, and sees what came back. Meta charges the client, not BuzingBee.
const crypto = require("crypto");
const Lead = require("../models/Lead");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { setup, isReady, graph, graphAll, tokenFor, isFromMeta } = require("../services/whatsappCloud");
const { KEY_IS_DEAD, isId, tokenOf, templatesOf, findTemplate, toWhatsApp, sendTemplate, sendText, openUntil, welcomeSources, readWelcome } = require("../services/whatsappSend");
const { CATEGORIES, LANGUAGES, readTemplate, view } = require("../services/whatsappTemplates");
const { wordOf, answered } = require("../services/whatsappOffers");
const { encrypt, decrypt } = require("../utils/secretBox");
const { currentCompany, inCompany, acrossCompanies } = require("../utils/tenant");
const { ok, created, bad, notFound, fail } = require("../utils/respond");
const { included } = require("./crmCampaignController");

const WRONG_PIN = 133005;
const MAX_TEXT = 4096; // Meta's
// Meta's own words reach the person; anything else is a fault of ours
const failed = async (res, message, error) => {
  if (error.code === KEY_IS_DEAD) {
    await WhatsAppAccount.updateOne({}, { $set: { lost: true } }).catch(() => {});
    return bad(res, "WhatsApp is no longer connected. Connect it again.");
  }
  return error.meta ? bad(res, error.message) : fail(res, message, error);
};

// Runs with the company's working number, or says why there is none
const withAccount = (message, run) => async (req, res) => {
  try {
    const account = await WhatsAppAccount.findOne();
    if (!account) return bad(res, "Connect your WhatsApp number first");
    if (account.lost) return bad(res, "WhatsApp is no longer connected. Connect it again.");
    return await run(req, res, account);
  } catch (error) {
    return failed(res, message, error);
  }
};

// What makes a joined number work: Meta tells us what happens on it, and it is registered for
// sending. Safe to run again; what goes wrong is kept, to be shown with a "Try again".
const finish = async (account, pin) => {
  const token = tokenOf(account);
  try {
    await graph(`${account.wabaId}/subscribed_apps`, { method: "POST", token });
    const number = await graph(account.phoneNumberId, { token, params: { fields: "display_phone_number,platform_type" } });
    account.phone = number.display_phone_number || account.phone;
    // one from the WhatsApp Business app is registered already, and must not be again
    if (number.platform_type !== "CLOUD_API") {
      const use = pin || decrypt(account.pinEncrypted) || String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
      await graph(`${account.phoneNumberId}/register`, { method: "POST", token, body: { messaging_product: "whatsapp", pin: use } });
      account.pinEncrypted = encrypt(use);
    }
    Object.assign(account, { ready: true, problem: "", needsPin: false });
  } catch (error) {
    if (!error.meta) throw error;
    Object.assign(account, { ready: false, problem: error.message, needsPin: error.code === WRONG_PIN, lost: error.code === KEY_IS_DEAD });
  }
  await account.save();
};

// GET /crm/whatsapp — what Meta's window needs, and the number with how it is doing
const getWhatsApp = async (req, res) => {
  try {
    const { appId, configId, version } = setup();
    const out = { available: isReady(), signup: isReady() ? { appId, configId, version } : null, account: null, categories: CATEGORIES, languages: LANGUAGES };
    const account = await WhatsAppAccount.findOne();
    if (!account) return ok(res, out);
    let live = {};
    let unread = "";
    if (account.ready) {
      try {
        live = await graph(account.phoneNumberId, {
          token: tokenOf(account),
          params: { fields: "display_phone_number,verified_name,quality_rating,status,name_status,whatsapp_business_manager_messaging_limit" },
        });
        if (account.lost) await account.set({ lost: false }).save();
      } catch (error) {
        if (!error.meta) throw error;
        if (error.code === KEY_IS_DEAD) await account.set({ lost: true }).save();
        else unread = error.message;
      }
    }
    out.account = {
      phone: live.display_phone_number || account.phone,
      name: live.verified_name || "",
      quality: live.quality_rating || "",
      status: live.status || "",
      limit: live.whatsapp_business_manager_messaging_limit || "",
      nameStatus: live.name_status || "",
      ready: account.ready,
      lost: account.lost,
      problem: account.problem || unread,
      needsPin: account.needsPin,
      endsAt: account.tokenEndsAt,
      connectedAt: account.createdAt,
      connectedBy: account.connectedBy,
      welcome: account.welcome,
      manager: `https://business.facebook.com/latest/whatsapp_manager/overview?asset_id=${account.wabaId}`,
    };
    out.sources = await welcomeSources();
    out.automation = await included(req, "Automation");
    return ok(res, out);
  } catch (error) {
    return fail(res, "Failed to load WhatsApp", error);
  }
};

// POST /crm/whatsapp/connect { code, wabaId, phoneNumberId } — what Meta's window gave the browser.
// The ids are only a hint: the key made from the code opens nothing but that client's own account.
const connect = async (req, res) => {
  try {
    if (!isReady()) return bad(res, "WhatsApp is not switched on yet. Please contact BuzingBee.");
    const { code, wabaId, phoneNumberId = "" } = req.body || {};
    if (typeof code !== "string" || !code || code.length > 2000) return bad(res, "Meta's window was not finished. Please try again.");
    if (!isId(wabaId) || (phoneNumberId && !isId(phoneNumberId))) return bad(res, "Meta did not say which number was chosen. Please try again.");

    const { token, endsAt } = await tokenFor(code);
    const numbers = await graphAll(`${wabaId}/phone_numbers`, { token, params: { fields: "id,display_phone_number", sort: "last_onboarded_time.desc" } });
    // one from the WhatsApp Business app comes without its id: then the one joined last
    const number = phoneNumberId ? numbers.find((n) => n.id === phoneNumberId) : numbers[0];
    if (!number) return bad(res, "No phone number was added. Open Meta's window again and add one.");

    const company = currentCompany();
    const taken = await acrossCompanies(() => WhatsAppAccount.findOne({ wabaId, company: { $ne: company } }).select("_id").lean());
    if (taken) return bad(res, "This WhatsApp account is already connected to another CRM. Disconnect it there first.");

    const account = (await WhatsAppAccount.findOne()) || new WhatsAppAccount();
    if (account.wabaId && account.wabaId !== wabaId) {
      await leave(account);
      account.welcome = undefined; // its template was on the other account
    }
    if (account.phoneNumberId !== number.id) account.pinEncrypted = "";
    Object.assign(account, {
      wabaId,
      phoneNumberId: number.id,
      phone: number.display_phone_number || "",
      tokenEncrypted: encrypt(token),
      tokenEndsAt: endsAt,
      connectedBy: req.admin.username,
      ready: false,
      lost: false,
    });
    await account.save(); // the code works once: what follows can be tried again without it
    await finish(account);
    return ok(res, { ready: account.ready, problem: account.problem });
  } catch (error) {
    if (error.code === 11000) return bad(res, "This WhatsApp account is already connected. Refresh the page.");
    // here a dead key is the code's fault, not the saved number's
    return error.meta ? bad(res, error.message) : fail(res, "Could not connect WhatsApp", error);
  }
};

// POST /crm/whatsapp/finish { pin } — again, what didn't work while connecting
const tryAgain = withAccount("Could not finish connecting WhatsApp", async (req, res, account) => {
  const pin = String(req.body?.pin || "").trim();
  if (pin && !/^\d{6}$/.test(pin)) return bad(res, "The PIN is 6 numbers", { pin: "The PIN is 6 numbers" });
  await finish(account, pin);
  return account.ready ? ok(res, { ready: true }) : bad(res, account.problem);
});

// Stop hearing from it. The number, its templates and its Meta account stay the client's
const leave = (account) =>
  graph(`${account.wabaId}/subscribed_apps`, { method: "DELETE", token: tokenOf(account) }).catch((error) => {
    console.warn("[whatsapp] could not unsubscribe a client's account:", error.message);
  });

// DELETE /crm/whatsapp
const disconnect = async (_req, res) => {
  try {
    const account = await WhatsAppAccount.findOne();
    if (!account) return notFound(res, "WhatsApp number");
    await leave(account);
    await WhatsAppAccount.deleteOne({ _id: account._id });
    return ok(res);
  } catch (error) {
    return fail(res, "Could not disconnect WhatsApp", error);
  }
};

// GET /crm/whatsapp/templates — always from Meta, so a status is never old here
const listTemplates = withAccount("Failed to load the templates", async (_req, res, account) => {
  return ok(res, { templates: (await templatesOf(account)).map(view) });
});

// POST /crm/whatsapp/templates — goes to Meta for approval
const createTemplate = withAccount("Could not create the template", async (req, res, account) => {
  const { value, fields } = readTemplate(req.body);
  if (fields) return bad(res, Object.values(fields)[0], fields);
  const made = await graph(`${account.wabaId}/message_templates`, { method: "POST", token: tokenOf(account), body: value });
  return created(res, { id: made.id, status: made.status, category: made.category });
});

// DELETE /crm/whatsapp/templates/:id — this language only
const deleteTemplate = withAccount("Could not delete the template", async (req, res, account) => {
  const template = await findTemplate(account, req.params.id);
  if (!template) return notFound(res, "Template");
  if (account.welcome?.on && account.welcome.templateId === template.id) return bad(res, "New leads get this template. Choose another one in Automation first.");
  await graph(`${account.wabaId}/message_templates`, { method: "DELETE", token: tokenOf(account), params: { hsm_id: template.id, name: template.name } });
  return ok(res);
});

// PUT /crm/whatsapp/welcome { on, templateId, sources, fills: [{ part, name, from, text }] } — what a
// new lead gets by itself. Turned off, the rest stays for the next time
const saveWelcome = withAccount("Could not save the automatic message", async (req, res, account) => {
  if (!req.body?.on) {
    await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { "welcome.on": false, "welcome.problem": "" } });
    return ok(res);
  }
  if (!account.ready) return bad(res, "Finish connecting your WhatsApp number first");
  const { value, error, fields } = await readWelcome(account, req.body);
  if (error) return bad(res, error, fields);
  await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { welcome: value } });
  return ok(res);
});

// Someone we have a chat with: their number as it is saved, which is Meta's id if they hide it
const inChat = async (phone) => typeof phone === "string" && phone && (await WhatsAppMessage.exists({ phone })) && phone;

// POST /crm/whatsapp/messages { phone, templateId, header: { "1": "" }, body: { "1": "Asha" } }, or { phone, text }
const sendMessage = withAccount("Could not send the message", async (req, res, account) => {
  if (!account.ready) return bad(res, "Finish connecting your WhatsApp number first");
  const phone = (await inChat(req.body?.phone)) || toWhatsApp(req.body?.phone);
  if (!phone) return bad(res, "Enter a 10-digit mobile number", { phone: "Enter a 10-digit mobile number" });
  if (req.body.text !== undefined) {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return bad(res, "Write a message");
    if (text.length > MAX_TEXT) return bad(res, `${MAX_TEXT} letters at most`);
    const { id, error } = await sendText(account, { phone, text, byName: req.admin.username });
    return error ? bad(res, error) : created(res, { id });
  }
  const template = await findTemplate(account, String(req.body?.templateId || ""));
  if (!template) return notFound(res, "Template");
  const { id, error } = await sendTemplate(account, { template, phone, values: req.body, byName: req.admin.username });
  if (error) return bad(res, error);
  return created(res, { id });
});

const last10 = (phone) => String(phone || "").replace(/\D/g, "").slice(-10);
const isNumber = (phone) => /^\d{8,15}$/.test(phone);
// The newest lead with each of these numbers: { "9876543210": { id, name } }
// ponytail: reads the company's phone column; keep a digits-only field on Lead if this gets slow
const leadsOf = async (phones) => {
  const wanted = new Set(phones.filter(isNumber).map(last10));
  if (!wanted.size) return {};
  const leads = await Lead.find({ phone: { $ne: "" } }).sort({ createdAt: 1 }).select("phone contactPerson businessName").lean();
  const of = {};
  for (const l of leads) if (wanted.has(last10(l.phone))) of[last10(l.phone)] = { id: String(l._id), name: l.contactPerson || l.businessName };
  return of;
};

// GET /crm/whatsapp/chats — everyone we talk with, the latest first. Someone who only got an offer
// and never answered is on the campaign's own page, not here
// ponytail: groups all their messages each time, 200 chats; a chat record of its own when that is slow
const listChats = async (_req, res) => {
  try {
    const rows = await WhatsAppMessage.aggregate([
      { $match: { phone: { $ne: "" } } },
      { $sort: { at: 1, _id: 1 } },
      {
        $group: {
          _id: "$phone",
          name: { $max: "$name" },
          talk: { $max: { $cond: [{ $ifNull: ["$campaign", false] }, 0, 1] } },
          text: { $last: "$text" },
          direction: { $last: "$direction" },
          status: { $last: "$status" },
          at: { $last: "$at" },
        },
      },
      { $match: { talk: 1 } },
      { $sort: { at: -1 } },
      { $limit: 200 },
    ]);
    const leads = await leadsOf(rows.map((r) => r._id));
    return ok(res, { chats: rows.map(({ _id, talk: _talk, name, ...c }) => ({ phone: _id, name: leads[last10(_id)]?.name || name, ...c })) });
  } catch (error) {
    return fail(res, "Failed to load the chats", error);
  }
};

// GET /crm/whatsapp/chats/:phone — one of them: its last 300 messages, oldest first, and until when
// they can be written to in our own words
const getChat = async (req, res) => {
  try {
    const { phone } = req.params;
    const [messages, until, leads] = await Promise.all([
      WhatsAppMessage.find({ phone }).sort({ at: -1, _id: -1 }).limit(300).select("direction name text template status error byName at").lean(),
      openUntil(phone),
      leadsOf([phone]),
    ]);
    if (!messages.length) return notFound(res, "Chat");
    return ok(res, {
      name: leads[last10(phone)]?.name || messages.find((m) => m.name)?.name || "",
      lead: leads[last10(phone)]?.id || null,
      openUntil: until,
      messages: messages.reverse().map(({ _id, name: _name, ...m }) => ({ id: String(_id), ...m })),
    });
  } catch (error) {
    return fail(res, "Failed to load the chat", error);
  }
};

// ---- what Meta tells us (routes/hookRoutes.js) ----

// GET /hooks/whatsapp — Meta checks the address once, when it is typed into the app's settings
const verifyHook = (req, res) => {
  const ours = process.env.META_WEBHOOK_VERIFY_TOKEN;
  const { "hub.mode": mode, "hub.verify_token": theirs, "hub.challenge": challenge } = req.query;
  if (!ours || mode !== "subscribe" || theirs !== ours) return res.sendStatus(403);
  return res.type("text/plain").send(String(challenge || ""));
};

const wordsOf = (m) =>
  m.text?.body ||
  m.button?.text ||
  m.interactive?.button_reply?.title ||
  m.interactive?.list_reply?.title ||
  m.reaction?.emoji ||
  [`[${m.type || "message"}]`, m[m.type]?.caption].filter(Boolean).join(" ");
const when = (seconds) => (Number(seconds) ? new Date(Number(seconds) * 1000) : new Date());

const saveIncoming = async (m, contact) => {
  const phone = String(m.from || m.from_user_id || "");
  const text = String(wordsOf(m)).slice(0, 5000);
  const word = wordOf(text);
  await WhatsAppMessage.updateOne(
    { wamid: m.id },
    { $setOnInsert: { direction: "in", phone, name: String(contact?.profile?.name || "").slice(0, 100), text, word, at: when(m.timestamp) } },
    { upsert: true },
  );
  await answered(phone, word);
};

// One they wrote on the phone, in the WhatsApp Business app. Its status can be here first
const saveEcho = (m) =>
  WhatsAppMessage.updateOne(
    { wamid: m.id },
    {
      $set: { phone: String(m.to || m.to_user_id || ""), text: String(wordsOf(m)).slice(0, 5000), byName: "WhatsApp app" },
      $setOnInsert: { direction: "out", status: "sent", at: when(m.timestamp) },
    },
    { upsert: true },
  );

// They can come in any order, so a status only ever moves on
const BEFORE = { delivered: ["", "sent"], read: ["", "sent", "delivered"], failed: ["", "sent"] };
const saveStatus = async (s) => {
  if (!WhatsAppMessage.STATUSES.includes(s.status)) return;
  await WhatsAppMessage.updateOne(
    { wamid: s.id },
    { $setOnInsert: { direction: "out", phone: String(s.recipient_id || ""), status: "sent", at: when(s.timestamp) } },
    { upsert: true },
  );
  if (!BEFORE[s.status]) return;
  const e = s.errors?.[0];
  const error = e ? String(e.error_data?.details || e.message || e.title || "").slice(0, 500) : "";
  await WhatsAppMessage.updateOne({ wamid: s.id, status: { $in: BEFORE[s.status] } }, { $set: { status: s.status, error } });
};

const GONE = ["PARTNER_REMOVED", "PARTNER_APP_UNINSTALLED", "ACCOUNT_DELETED"];
const takeChange = async (wabaId, { field, value = {} }) => {
  const id = String((field === "account_update" && value.waba_info?.waba_id) || wabaId);
  const account = await acrossCompanies(() => WhatsAppAccount.findOne({ wabaId: id }).select("company").lean());
  if (!account) return; // one that has left us
  await inCompany(account.company, async () => {
    if (field === "account_update" && GONE.includes(value.event)) await WhatsAppAccount.updateOne({ wabaId: id }, { $set: { lost: true } });
    if (field === "smb_message_echoes") for (const m of value.message_echoes || []) if (m.id) await saveEcho(m);
    if (field !== "messages") return;
    for (const [i, m] of (value.messages || []).entries()) if (m.id) await saveIncoming(m, value.contacts?.[i] || value.contacts?.[0]);
    for (const s of value.statuses || []) if (s.id) await saveStatus(s);
  });
};

// POST /hooks/whatsapp — saved first, answered after: Meta sends again what got no 200
const takeHook = async (req, res) => {
  if (!isFromMeta(req.rawBody, req.get("x-hub-signature-256"))) return res.sendStatus(401);
  try {
    for (const entry of req.body?.entry || []) for (const change of entry.changes || []) await takeChange(entry.id, change);
    return res.sendStatus(200);
  } catch (error) {
    console.error("[whatsapp] webhook not saved, Meta will send it again:", error.message);
    return res.sendStatus(500);
  }
};

module.exports = {
  getWhatsApp, connect, tryAgain, disconnect,
  listTemplates, createTemplate, deleteTemplate,
  saveWelcome, listChats, getChat, sendMessage,
  verifyHook, takeHook,
};

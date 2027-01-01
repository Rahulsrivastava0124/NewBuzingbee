// The CRM, WhatsApp: a client joins their own numbers through Meta's window (Embedded Signup v4),
// makes templates, sends them, and sees what came back. Meta charges the client, not BuzingBee.
const crypto = require("crypto");
const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppCampaign = require("../models/WhatsAppCampaign");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { sniffInvoiceType } = require("../utils/imageSniff");
const { setup, isReady, graph, graphAll, uploadSample, tokenFor, isFromMeta } = require("../services/whatsappCloud");
const { KEY_IS_DEAD, isId, tokenOf, templatesOf, findTemplate, toWhatsApp, readFile, sendTemplate, sendText, talkWith, welcomeSources, readWelcome, readFollowUp, fileOf, sendFile, sendChoices } = require("../services/whatsappSend");
const { CATEGORIES, LANGUAGES, readTemplate, readChange, samplesOf, mediasOf, view, readyView, readReady } = require("../services/whatsappTemplates");
const { VERTICALS, profileOf, readProfile, saveProfile, healthOf } = require("../services/whatsappProfile");
const { wordOf, answered } = require("../services/whatsappOffers");
const { saveCharge, readWallet, writeWallet, readSpend } = require("../services/whatsappWallet");
const { encrypt, decrypt } = require("../utils/secretBox");
const { currentCompany, inCompany, acrossCompanies } = require("../utils/tenant");
const { ok, created, bad, notFound, fail } = require("../utils/respond");
const { included } = require("./crmCampaignController");
const { last10 } = require("../models/CallRecord");

const WRONG_PIN = 133005;
const MAX_TEXT = 4096; // Meta's
// Meta's own words reach the person; anything else is a fault of ours
const failed = async (res, message, error, account) => {
  if (error.code === KEY_IS_DEAD) {
    await WhatsAppAccount.updateMany({ wabaId: (error.account || account)?.wabaId }, { $set: { lost: true } }).catch(() => {});
    return bad(res, "WhatsApp is no longer connected. Connect it again.");
  }
  return error.meta ? bad(res, error.message) : fail(res, message, error);
};

// Work done with this number, not the main one: a dead key is then this one's (failed)
const using = (account, work) =>
  work.catch((error) => {
    throw Object.assign(error, { account });
  });

const byId = (id) => (mongoose.isValidObjectId(id) ? WhatsAppAccount.findById(id) : null);

// Runs with the number in the address, once it works
const withNumber = (message, run) => async (req, res) => {
  let account;
  try {
    account = await byId(req.params.id);
    if (!account) return notFound(res, "WhatsApp number");
    if (!account.ready || account.lost) return bad(res, "Finish connecting this number first");
    return await run(req, res, account);
  } catch (error) {
    return failed(res, message, error, account);
  }
};

// Runs with the company's main number, or says why there is none
const withAccount = (message, run) => async (req, res) => {
  let account;
  try {
    account = await WhatsAppAccount.mainAccount();
    if (!account) return bad(res, "Connect your WhatsApp number first");
    if (account.lost) return bad(res, "WhatsApp is no longer connected. Connect it again.");
    return await run(req, res, account);
  } catch (error) {
    return failed(res, message, error, account);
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

// One number, with how it is doing at Meta
const details = async (account) => {
  let live = {};
  let photo = "";
  let unread = "";
  // also before it is ready: its name and photo are there already
  try {
    [live, photo] = await Promise.all([
      graph(account.phoneNumberId, {
        token: tokenOf(account),
        params: { fields: "display_phone_number,verified_name,quality_rating,status,name_status,whatsapp_business_manager_messaging_limit" },
      }),
      profileOf(account).then((p) => p.photo, () => ""), // the number shows without it too
    ]);
    if (account.lost) await account.set({ lost: false }).save();
  } catch (error) {
    if (!error.meta) throw error;
    if (error.code === KEY_IS_DEAD) await account.set({ lost: true }).save();
    else unread = error.message;
  }
  return {
    id: String(account._id),
    wabaId: account.wabaId,
    phoneNumberId: account.phoneNumberId,
    phone: live.display_phone_number || account.phone,
    name: live.verified_name || "",
    photo,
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
    followUp: account.followUp,
    manager: `https://business.facebook.com/latest/whatsapp_manager/overview?asset_id=${account.wabaId}`,
    // this number's own page there. Only Meta can join a Facebook Page or Instagram to it: no API does
    social: `https://business.facebook.com/latest/whatsapp_manager/phone_numbers/?asset_id=${account.wabaId}&tab=phone-numbers&childRoute=PHONE_PROFILE%2FPROFILE&id=${account.phoneNumberId}`,
  };
};

// GET /crm/whatsapp — what Meta's window needs, all the numbers, and the main one as `account`
const getWhatsApp = async (req, res) => {
  try {
    const { appId, configId, version } = setup();
    const out = { available: isReady(), signup: isReady() ? { appId, configId, version } : null, account: null, accounts: [], categories: CATEGORIES, languages: LANGUAGES };
    const main = await WhatsAppAccount.mainAccount();
    if (!main) return ok(res, out);
    const others = await WhatsAppAccount.find({ _id: { $ne: main._id } }).sort({ createdAt: 1 });
    out.accounts = await Promise.all([main, ...others].map(details));
    [out.account] = out.accounts;
    out.sources = await welcomeSources();
    out.automation = await included(req, "Automation");
    return ok(res, out);
  } catch (error) {
    return fail(res, "Failed to load WhatsApp", error);
  }
};

// Everything goes from this one now. The automatic message goes along if its template is there too
const makeMain = async (account, before) => {
  if (before && before.wabaId === account.wabaId) {
    account.welcome = before.welcome;
    account.followUp = before.followUp;
  }
  await WhatsAppAccount.updateMany({ _id: { $ne: account._id } }, { $set: { main: false } });
  await account.set({ main: true }).save();
};

// PUT /crm/whatsapp/numbers/:id/main
const chooseMain = withNumber("Could not change the main number", async (_req, res, account) => {
  const before = await WhatsAppAccount.mainAccount();
  if (!before._id.equals(account._id)) await makeMain(account, before);
  return ok(res);
});

// GET /crm/whatsapp/numbers/:id/health — can it send, and what Meta wants done if not
const getHealth = withNumber("Could not check the number", async (_req, res, account) => ok(res, await healthOf(account)));

// GET /crm/whatsapp/numbers/:id/profile — what customers see on it
const getProfile = withNumber("Failed to load the profile", async (_req, res, account) => ok(res, { profile: await profileOf(account), verticals: VERTICALS }));

// PUT /crm/whatsapp/numbers/:id/profile — a form: about, address, description, email, website, website2, vertical, photo
const setProfile = withNumber("Could not save the profile", async (req, res, account) => {
  if (req.file && !["image/jpeg", "image/png"].includes(req.file.mimetype)) return bad(res, "The photo must be a JPG or PNG");
  const { change, fields } = readProfile(req.body, await profileOf(account));
  if (fields) return bad(res, Object.values(fields)[0], fields);
  await saveProfile(account, change, req.file);
  return ok(res);
});

// POST /crm/whatsapp/connect { code, wabaId, phoneNumberId } — what Meta's window gave the browser.
// The ids are only a hint: the key made from the code opens nothing but that client's own account.
const connect = async (req, res) => {
  try {
    if (!isReady()) return bad(res, "WhatsApp is not switched on yet. Please contact BuzingBee.");
    const { code, wabaId, phoneNumberId = "" } = req.body || {};
    if (typeof code !== "string" || !code || code.length > 2000) return bad(res, "Meta's window was not finished. Please try again.");
    if (!isId(wabaId) || (phoneNumberId && !isId(phoneNumberId))) return bad(res, "Meta did not say which number was chosen. Please try again.");

    const { token, endsAt } = await tokenFor(code);
    const numbers = await graphAll(`${wabaId}/phone_numbers`, { token, params: { fields: "id,display_phone_number" } });
    // one from the WhatsApp Business app comes without its id: then the one joined last, which Meta lists first
    const number = phoneNumberId ? numbers.find((n) => n.id === phoneNumberId) : numbers[0];
    if (!number) return bad(res, "No phone number was added. Open Meta's window again and add one.");

    const company = currentCompany();
    const taken = await acrossCompanies(() => WhatsAppAccount.findOne({ wabaId, company: { $ne: company } }).select("_id").lean());
    if (taken) return bad(res, "This WhatsApp account is already connected to another CRM. Disconnect it there first.");

    const account = (await WhatsAppAccount.findOne({ phoneNumberId: number.id })) || new WhatsAppAccount();
    const key = { tokenEncrypted: encrypt(token), tokenEndsAt: endsAt, lost: false };
    Object.assign(account, key, { wabaId, phoneNumberId: number.id, phone: number.display_phone_number || "", connectedBy: req.admin.username, ready: false });
    await account.save(); // the code works once: what follows can be tried again without it
    await WhatsAppAccount.updateMany({ wabaId }, { $set: key }); // it opens the other numbers there too
    const main = await WhatsAppAccount.mainAccount();
    if (main.lost) await makeMain(account, main); // one that works, instead of one that doesn't
    await finish(account);
    return ok(res, { ready: account.ready, problem: account.problem });
  } catch (error) {
    if (error.code === 11000) return bad(res, "This WhatsApp account is already connected. Refresh the page.");
    // here a dead key is the code's fault, not the saved number's
    return error.meta ? bad(res, error.message) : fail(res, "Could not connect WhatsApp", error);
  }
};

// POST /crm/whatsapp/finish { id, pin } — again, what didn't work while connecting
const tryAgain = async (req, res) => {
  let account;
  try {
    account = await byId(req.body?.id);
    if (!account) return notFound(res, "WhatsApp number");
    const pin = String(req.body.pin || "").trim();
    if (pin && !/^\d{6}$/.test(pin)) return bad(res, "The PIN is 6 numbers", { pin: "The PIN is 6 numbers" });
    await finish(account, pin);
    return account.ready ? ok(res, { ready: true }) : bad(res, account.problem);
  } catch (error) {
    return failed(res, "Could not finish connecting WhatsApp", error, account);
  }
};

// Stop hearing from it. The number, its templates and its Meta account stay the client's
const leave = (account) =>
  graph(`${account.wabaId}/subscribed_apps`, { method: "DELETE", token: tokenOf(account) }).catch((error) => {
    console.warn("[whatsapp] could not unsubscribe a client's account:", error.message);
  });

// DELETE /crm/whatsapp/numbers/:id
const disconnect = async (req, res) => {
  try {
    const account = await byId(req.params.id);
    if (!account) return notFound(res, "WhatsApp number");
    const main = await WhatsAppAccount.mainAccount();
    // Meta tells us of all the numbers of an account together
    if (!(await WhatsAppAccount.exists({ wabaId: account.wabaId, _id: { $ne: account._id } }))) await leave(account);
    await WhatsAppAccount.deleteOne({ _id: account._id });
    const next = main._id.equals(account._id) && (await WhatsAppAccount.findOne().sort({ lost: 1, ready: -1, createdAt: 1 }));
    if (next) await makeMain(next, account);
    return ok(res);
  } catch (error) {
    return fail(res, "Could not disconnect WhatsApp", error);
  }
};

// Templates belong to Meta's account, and all its numbers share them. One number for each account that
// still works, the main one first, with the phones of all of them
const perAccount = async (main) => {
  const numbers = [main, ...(await WhatsAppAccount.find({ _id: { $ne: main._id }, lost: false }).sort({ ready: -1, createdAt: 1 }))];
  const wabas = [...new Set(numbers.map((n) => n.wabaId))];
  return wabas.map((wabaId) => numbers.filter((n) => n.wabaId === wabaId)).map((same) => ({ account: same[0], phones: same.map((n) => n.phone) }));
};

// A template of any of their numbers: { account, template }, or {}
const whoseTemplate = async (main, id) => {
  if (!isId(id)) return {};
  for (const { account } of await perAccount(main)) {
    const template = await using(account, findTemplate(account, id));
    if (template) return { account, template };
  }
  return {};
};

// GET /crm/whatsapp/templates — always from Meta, so a status is never old here. Each says whose it is:
// numberId, phones, and main when campaigns and the automatic message can use it. missing: the phones
// of another account that Meta did not answer for
const listTemplates = withAccount("Failed to load the templates", async (_req, res, main) => {
  const missing = [];
  const lists = await Promise.all(
    (await perAccount(main)).map(async ({ account, phones }) => {
      try {
        return (await templatesOf(account)).map((t) => ({ ...view(t), numberId: String(account._id), phones, main: account === main }));
      } catch (error) {
        if (account === main || !error.meta) throw error;
        if (error.code === KEY_IS_DEAD) await WhatsAppAccount.updateMany({ wabaId: account.wabaId }, { $set: { lost: true } });
        missing.push(...phones);
        return [];
      }
    }),
  );
  return ok(res, { templates: lists.flat(), missing });
});

// Which number something is made for: numberId, or the main one without it
const numberFor = async (main, id) => {
  const account = id ? await byId(id) : main;
  return account && !account.lost ? { account } : { fields: { numberId: "Choose a number that is connected" } };
};
const wrong = (res, fields) => bad(res, Object.values(fields)[0], fields);

// POST /crm/whatsapp/templates/check — the form before it is sent, files as { mimetype, size }: is anything wrong?
const checkTemplate = withAccount("Could not check the template", async (req, res, main) => {
  const number = await numberFor(main, req.body?.numberId);
  const fields = { ...number.fields, ...readTemplate(req.body || {}, req.body?.files).fields };
  return Object.keys(fields).length ? wrong(res, fields) : ok(res);
});

const made = ({ id, status, category }) => ({ id, status, category });
// The form, by itself or with files: { template: the form as JSON, files }. null when it can't be read
const formOf = ({ body, files }) => {
  if (!files?.length && typeof body?.template !== "string") return body || {};
  try {
    return JSON.parse(body.template) || {};
  } catch {
    return null;
  }
};
const UNREAD = "The form could not be read. Please try again.";
// Every file goes to Meta first, and its handle in the place that waits for it
const giveFiles = async (account, components, files) => {
  for (const [i, handle] of samplesOf({ components }).entries()) handle.push(await using(account, uploadSample(tokenOf(account), files[i])));
};

// POST /crm/whatsapp/templates — goes to Meta for approval. The form, or with a photo, video or PDF on
// top or on its cards too (formOf)
const createTemplate = withAccount("Could not create the template", async (req, res, main) => {
  const form = formOf(req);
  if (!form) return bad(res, UNREAD);
  const { account, fields: noNumber } = await numberFor(main, form.numberId);
  if (noNumber) return wrong(res, noNumber);
  const { value, fields } = readTemplate(form, req.files);
  if (fields) return wrong(res, fields);
  await giveFiles(account, value.components, req.files);
  return created(res, made(await using(account, graph(`${account.wabaId}/message_templates`, { method: "POST", token: tokenOf(account), body: value }))));
});

// GET /crm/whatsapp/library?language= — Meta's own ready templates
const listReady = withAccount("Failed to load the ready templates", async (req, res, main) => {
  const language = LANGUAGES.includes(req.query.language) ? req.query.language : "en_US";
  return ok(res, { templates: readyView(await graphAll("message_template_library", { token: tokenOf(main), params: { language } })) });
});

// POST /crm/whatsapp/library { numberId, name, ready, language, buttons } — one of them, as their own
const createReady = withAccount("Could not create the template", async (req, res, main) => {
  const { account, fields: noNumber } = await numberFor(main, req.body?.numberId);
  const { value, fields } = readReady(req.body || {});
  if (noNumber || fields) return wrong(res, { ...noNumber, ...fields });
  return created(res, made(await using(account, graph(`${account.wabaId}/message_templates`, { method: "POST", token: tokenOf(account), body: value }))));
});

// PUT /crm/whatsapp/templates/:id — the same form for one that is there; Meta checks it again. kept: for each
// place of a file, which of the files it has now stays (0, 1...), or null for the next one of `files`
const updateTemplate = withAccount("Could not change the template", async (req, res, main) => {
  const form = formOf(req);
  if (!form) return bad(res, UNREAD);
  const { account, template } = await whoseTemplate(main, req.params.id);
  if (!template) return notFound(res, "Template");
  const { cannotEdit } = view(template);
  if (cannotEdit) return bad(res, cannotEdit);
  if (await WhatsAppCampaign.exists({ "template.id": template.id, status: { $in: ["scheduled", "sending"] } })) return bad(res, "A campaign is using this template. Stop it first, or wait until it is done.");

  const has = mediasOf(template);
  const sent = [...(req.files || [])];
  const files = [];
  for (const n of Array.isArray(form.kept) ? form.kept.slice(0, 10) : []) files.push(Number.isInteger(n) && has[n] ? await readFile(has[n].url) : sent.shift());
  const { body, blanks, fields } = readChange(template, form, files);
  if (fields) return wrong(res, fields);
  // what goes in its blanks is set in Automation
  if (blanks && [main.welcome, main.followUp].some((s) => s?.on && s.templateId === template.id)) return wrong(res, { body: "This template goes to leads by itself. Keep the same blanks, or turn it off in Automation first" });
  await giveFiles(account, body.components, files);
  await using(account, graph(template.id, { method: "POST", token: tokenOf(account), body }));
  return ok(res);
});

// DELETE /crm/whatsapp/templates/:id — this language only
const deleteTemplate = withAccount("Could not delete the template", async (req, res, main) => {
  const { account, template } = await whoseTemplate(main, req.params.id);
  if (!template) return notFound(res, "Template");
  if ([main.welcome, main.followUp].some((s) => s?.on && s.templateId === template.id)) return bad(res, "This template goes to leads by itself. Choose another one in Automation first.");
  await using(account, graph(`${account.wabaId}/message_templates`, { method: "DELETE", token: tokenOf(account), params: { hsm_id: template.id, name: template.name } }));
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

// PUT /crm/whatsapp/follow-up { on, templateId, fills } — what a lead gets when its follow-up is due
const saveFollowUp = withAccount("Could not save the follow-up message", async (req, res, account) => {
  if (!req.body?.on) {
    await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { "followUp.on": false, "followUp.problem": "" } });
    return ok(res);
  }
  if (!account.ready) return bad(res, "Finish connecting your WhatsApp number first");
  const { value, error, fields } = await readFollowUp(account, req.body);
  if (error) return bad(res, error, fields);
  const since = (account.followUp.on && account.followUp.since) || new Date();
  await WhatsAppAccount.updateOne({ _id: account._id }, { $set: { followUp: { ...value, since } } });
  return ok(res);
});

// Someone we have a chat with: their number as it is saved, which is Meta's id if they hide it
const inChat = async (phone) => typeof phone === "string" && phone && (await WhatsAppMessage.exists({ phone })) && phone;

// POST /crm/whatsapp/messages { phone, templateId, header: { "1": "" }, body: { "1": "Asha" } }, or { phone, text }
const sendMessage = withAccount("Could not send the message", async (req, res, main) => {
  if (!main.ready) return bad(res, "Finish connecting your WhatsApp number first");
  const phone = (await inChat(req.body?.phone)) || toWhatsApp(req.body?.phone);
  if (!phone) return bad(res, "Enter a 10-digit mobile number", { phone: "Enter a 10-digit mobile number" });
  if (req.file) {
    const { mimetype, size } = req.file;
    if (!["image/jpeg", "image/png", "application/pdf"].includes(mimetype)) return bad(res, "Only a JPG or PNG photo, or a PDF, can be sent");
    if (mimetype !== "application/pdf" && size > 5 * 1024 * 1024) return bad(res, "A photo must be 5 MB or smaller");
    const caption = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (caption.length > 1024) return bad(res, "1024 letters at most with a file");
    const talk = await talkWith(phone);
    const { id, error } = await using(talk.account, sendFile(talk, { phone, file: req.file, caption, byName: req.admin.username }));
    return error ? bad(res, error) : created(res, { id });
  }
  if (req.body.options !== undefined) {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    const options = Array.isArray(req.body.options) ? req.body.options.map((o) => (typeof o === "string" ? o.trim() : "")) : [];
    if (!text) return bad(res, "Write a message");
    if (text.length > 1024) return bad(res, "1024 letters at most with buttons");
    if (!options.length || options.length > 10 || options.some((o) => !o || o.length > 20)) return bad(res, "1 to 10 buttons, each 1 to 20 letters");
    if (new Set(options.map((o) => o.toLowerCase())).size < options.length) return bad(res, "Two buttons have the same words");
    const talk = await talkWith(phone);
    const { id, error } = await using(talk.account, sendChoices(talk, { phone, text, options, byName: req.admin.username }));
    return error ? bad(res, error) : created(res, { id });
  }
  if (req.body.text !== undefined) {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return bad(res, "Write a message");
    if (text.length > MAX_TEXT) return bad(res, `${MAX_TEXT} letters at most`);
    const talk = await talkWith(phone);
    const { id, error } = await using(talk.account, sendText(talk, { phone, text, byName: req.admin.username }));
    return error ? bad(res, error) : created(res, { id });
  }
  const { account, template } = await whoseTemplate(main, String(req.body?.templateId || ""));
  if (!template) return notFound(res, "Template");
  if (!account.ready) return bad(res, "Finish connecting this template's number first");
  // in the chat they already have with us, when the template is there too
  const talk = await talkWith(phone);
  const from = talk.until && talk.account.wabaId === account.wabaId ? talk.account : account;
  const { id, error } = await using(from, sendTemplate(from, { template, phone, values: req.body, byName: req.admin.username }));
  if (error) return bad(res, error);
  return created(res, { id });
});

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
    const [messages, talk, leads, numbers] = await Promise.all([
      WhatsAppMessage.find({ phone }).sort({ at: -1, _id: -1 }).limit(300).select("direction name text template status error byName at file.mime file.name options").lean(),
      talkWith(phone),
      leadsOf([phone]),
      WhatsAppAccount.countDocuments(),
    ]);
    if (!messages.length) return notFound(res, "Chat");
    return ok(res, {
      name: leads[last10(phone)]?.name || messages.find((m) => m.name)?.name || "",
      lead: leads[last10(phone)]?.id || null,
      openUntil: talk.until,
      number: numbers > 1 && talk.until ? talk.account.phone : "", // which of theirs an answer goes from
      messages: messages.reverse().map(({ _id, name: _name, ...m }) => ({ id: String(_id), ...m })),
    });
  } catch (error) {
    return fail(res, "Failed to load the chat", error);
  }
};

// GET /crm/whatsapp/messages/:id/file — the photo or file of one message. What it is goes by its bytes: anything
// but a photo or PDF is only for saving, never for the browser to open
const getFile = async (req, res) => {
  try {
    const message = mongoose.isValidObjectId(req.params.id) && (await WhatsAppMessage.findById(req.params.id).select("number file").lean());
    if (!message?.file?.mediaId) return notFound(res, "File");
    const buffer = await fileOf(message);
    res.set({
      "Content-Type": sniffInvoiceType(buffer) || "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(message.file.name || "file")}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=86400",
    });
    return res.send(buffer);
  } catch (error) {
    return error.meta ? bad(res, error.message) : fail(res, "Failed to load the file", error);
  }
};

// ---- about how much is left in their Meta wallet ----

// GET /crm/whatsapp/spend?month=2027-01 — what the messages cost, day by day
const getSpend = async (req, res) => {
  try {
    return ok(res, await readSpend(String(req.query.month || "")));
  } catch (error) {
    return fail(res, "Failed to load the spend", error);
  }
};

// GET /crm/whatsapp/wallet
const getWallet = async (_req, res) => {
  try {
    return ok(res, await readWallet());
  } catch (error) {
    return fail(res, "Failed to load the Meta wallet", error);
  }
};

// PUT /crm/whatsapp/wallet — { amount }: what Meta shows now
const setWallet = async (req, res) => {
  try {
    const { error } = await writeWallet(req.body?.amount, req.admin.username);
    return error ? bad(res, error) : ok(res, await readWallet());
  } catch (error) {
    return fail(res, "Failed to save the Meta wallet", error);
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
  (m.contacts?.[0]?.phones?.[0]?.phone && `[contacts] ${m.contacts[0].phones[0].phone}`) ||
  [`[${m.type || "message"}]`, m[m.type]?.caption].filter(Boolean).join(" ");
const when = (seconds) => (Number(seconds) ? new Date(Number(seconds) * 1000) : new Date());

// The photo or file a message carries; our copy is made at once, without holding up Meta
const fileIn = (m) => {
  const media = ["image", "document"].includes(m.type) && m[m.type];
  return media?.id ? { file: { mediaId: String(media.id), mime: String(media.mime_type || ""), name: String(media.filename || "").slice(0, 200) } } : {};
};
const keepSoon = (wamid) =>
  WhatsAppMessage.findOne({ wamid }).select("number file").lean()
    .then((message) => message?.file?.mediaId && !message.file.key && fileOf(message))
    .catch((error) => console.error("[whatsapp] file not fetched:", error.message)); // tried again when it is opened

const saveIncoming = async (m, contact, number) => {
  const phone = String(m.from || m.from_user_id || "");
  const text = String(wordsOf(m)).slice(0, 5000);
  const word = wordOf(text);
  const { upsertedCount } = await WhatsAppMessage.updateOne(
    { wamid: m.id },
    { $setOnInsert: { direction: "in", phone, number, name: String(contact?.profile?.name || "").slice(0, 100), text, word, at: when(m.timestamp), ...fileIn(m) } },
    { upsert: true },
  );
  if (upsertedCount && fileIn(m).file) keepSoon(m.id);
  await answered(phone, word);
};

// One they wrote on the phone, in the WhatsApp Business app. Its status can be here first
const saveEcho = async (m, number) => {
  await WhatsAppMessage.updateOne(
    { wamid: m.id },
    {
      $set: { phone: String(m.to || m.to_user_id || ""), number, text: String(wordsOf(m)).slice(0, 5000), byName: "WhatsApp app", ...fileIn(m) },
      $setOnInsert: { direction: "out", status: "sent", at: when(m.timestamp) },
    },
    { upsert: true },
  );
  if (fileIn(m).file) keepSoon(m.id);
};

// They can come in any order, so a status only ever moves on
const BEFORE = { delivered: ["", "sent"], read: ["", "sent", "delivered"], failed: ["", "sent"] };
const saveStatus = async (s) => {
  if (!WhatsAppMessage.STATUSES.includes(s.status)) return;
  await WhatsAppMessage.updateOne(
    { wamid: s.id },
    { $setOnInsert: { direction: "out", phone: String(s.recipient_id || ""), status: "sent", at: when(s.timestamp) } },
    { upsert: true },
  );
  await saveCharge(s, when(s.timestamp));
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
  const number = String(value.metadata?.phone_number_id || "");
  await inCompany(account.company, async () => {
    if (field === "account_update" && GONE.includes(value.event)) await WhatsAppAccount.updateMany({ wabaId: id }, { $set: { lost: true } });
    if (field === "smb_message_echoes") for (const m of value.message_echoes || []) if (m.id) await saveEcho(m, number);
    if (field !== "messages") return;
    for (const [i, m] of (value.messages || []).entries()) if (m.id) await saveIncoming(m, value.contacts?.[i] || value.contacts?.[0], number);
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
  getWhatsApp, connect, tryAgain, chooseMain, disconnect, getHealth, getProfile, setProfile,
  listTemplates, checkTemplate, createTemplate, updateTemplate, deleteTemplate, listReady, createReady,
  saveWelcome, saveFollowUp, listChats, getChat, sendMessage, getFile,
  getWallet, setWallet, getSpend,
  verifyHook, takeHook,
};

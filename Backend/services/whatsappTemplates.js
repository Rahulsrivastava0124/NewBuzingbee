// WhatsApp templates: reading a new one from the form, and filling one in to send it.
// The limits are Meta's (WhatsApp docs, Templates > Components).
const { plainText } = require("../utils/validate");

const CATEGORIES = ["MARKETING", "UTILITY", "AUTHENTICATION"];
const LANGUAGES = ["en", "en_US", "en_GB", "hi", "bn", "gu", "kn", "ml", "mr", "pa", "ta", "te", "ur"];
const MAX_BUTTONS = 10;
const MAX_CARDS = 10;
const CARD_BUTTONS = ["QUICK_REPLY", "URL", "PHONE_NUMBER"];
const MOST = { URL: [2, "Only two buttons can open a website"], PHONE_NUMBER: [1, "Only one button can call"], COPY_CODE: [1, "Only one button can copy a code"], REQUEST_CONTACT_INFO: [1, "Only one button can ask for their number"] };
// What can be on top in place of a heading
const MEDIA = {
  IMAGE: { types: ["image/jpeg", "image/png"], mb: 5, what: "Choose a JPG or PNG photo" },
  VIDEO: { types: ["video/mp4"], mb: 16, what: "Choose an MP4 video" },
  DOCUMENT: { types: ["application/pdf"], mb: 16, what: "Choose a PDF" },
};

const VAR = /\{\{\s*([^{}\s]+)\s*\}\}/g;
const varsIn = (text) => [...new Set([...String(text || "").matchAll(VAR)].map((m) => m[1]))];
const fill = (text, values) => String(text || "").replace(VAR, (whole, name) => values[name] ?? whole);

const text = (v) => (typeof v === "string" ? plainText(v) : "");

const readButton = (b, most = 40) => {
  if (b?.type === "REQUEST_CONTACT_INFO") return { value: { type: b.type } }; // Meta writes what it says
  if (b?.type === "COPY_CODE") {
    const code = text(b.code);
    return /^[^\s{}]{1,20}$/.test(code) ? { value: { type: "COPY_CODE", example: code } } : { error: "Write the code: 20 letters at most, no spaces" };
  }
  const label = text(b?.text);
  if (!label) return { error: "Write what the button says" };
  if (label.length > most) return { error: `A button can have ${most} letters at most` };
  if (b.type === "QUICK_REPLY") return { value: { type: "QUICK_REPLY", text: label } };
  if (b.type === "URL") {
    let url = null;
    try {
      url = new URL(text(b.url));
    } catch { /* said below */ }
    if (!url || !/^https?:$/.test(url.protocol) || /[{}]/.test(b.url) || url.href.length > 2000) return { error: "Enter the full website address, like https://example.com" };
    return { value: { type: "URL", text: label, url: url.href } };
  }
  if (b.type === "PHONE_NUMBER") {
    const digits = text(b.phone).replace(/[^\d]/g, "").replace(/^0+/, "");
    const phone = digits.length === 10 ? `91${digits}` : digits;
    if (phone.length < 11 || phone.length > 15) return { error: "Enter the phone number to call" };
    return { value: { type: "PHONE_NUMBER", text: label, phone_number: `+${phone}` } };
  }
  return { error: "Choose what the button does" };
};

const readFile = (media, file) => {
  if (!media.types.includes(file?.mimetype)) return media.what;
  return file.size > media.mb * 1024 * 1024 ? `${media.mb} MB at most` : "";
};

// The message itself: { component } or { fields }
const readBody = (input) => {
  const fields = {};
  const body = text(input.body).replace(/\r\n/g, "\n").replace(VAR, "{{$1}}");
  const vars = varsIn(body);
  const examples = vars.map((_, i) => text(input.examples?.[i]));
  if (!body) fields.body = "Write the message";
  else if (body.length > 1024) fields.body = "1,024 letters at most";
  else if (vars.some((v, i) => v !== String(i + 1))) fields.body = "Number the blanks in order: {{1}}, {{2}}, {{3}}";
  else if (/^\{\{\d+\}\}|\{\{\d+\}\}$/.test(body)) fields.body = "Meta wants words before the first blank and after the last one";
  else if (/\{\{\d+\}\}\s*\{\{\d+\}\}/.test(body)) fields.body = "Put a word between two blanks";
  examples.forEach((e, i) => {
    if (!e) fields[`example${i}`] = "Meta needs an example";
  });
  return { fields, component: { type: "BODY", text: body, ...(vars.length && { example: { body_text: [examples] } }) } };
};

const readFooter = (input, fields) => {
  const footer = text(input.footer);
  if (footer.length > 60) fields.footer = "60 letters at most";
  else if (/[{}\n]/.test(footer)) fields.footer = "Plain words only here";
  return footer && { type: "FOOTER", text: footer };
};

// Each kind of template: gives its components, or puts what is wrong in `fields`
const KINDS = {
  // a message, with something on top and buttons if they like
  "": (input, [file], fields) => {
    const media = Object.hasOwn(MEDIA, input.headerType || "") ? MEDIA[input.headerType] : null;
    const wrong = media && readFile(media, file);
    if (wrong) fields.file = wrong;
    const header = media ? "" : text(input.header);
    if (header.length > 60) fields.header = "60 letters at most";
    else if (/[{}*_~`\n]/.test(header)) fields.header = "Plain words only here";
    const footer = readFooter(input, fields);
    const body = readBody(input);
    Object.assign(fields, body.fields);

    const list = Array.isArray(input.buttons) ? input.buttons : [];
    if (list.length > MAX_BUTTONS) fields.buttons = `${MAX_BUTTONS} buttons at most`;
    const buttons = list.slice(0, MAX_BUTTONS).map((b) => readButton(b));
    buttons.forEach((b, i) => {
      if (b.error) fields[`button${i}`] = b.error;
    });
    for (const [type, [most, say]] of Object.entries(MOST)) if (list.filter((b) => b?.type === type).length > most) fields.buttons = say;
    if (input.category !== "MARKETING" && list.some((b) => b?.type === "COPY_CODE")) fields.buttons = "Only a Marketing template can have a code to copy";
    const made = buttons.map((b) => b.value).filter(Boolean);
    return [
      media && { type: "HEADER", format: input.headerType, example: { header_handle: [] } },
      header && { type: "HEADER", format: "TEXT", text: header },
      body.component,
      footer,
      // Meta wants the quick replies together
      made.length && { type: "BUTTONS", buttons: [...made.filter((b) => b.type === "QUICK_REPLY"), ...made.filter((b) => b.type !== "QUICK_REPLY")] },
    ];
  },
  // a message, and 2 to 10 cards to swipe. Meta wants every card built the same: one kind of file, the
  // same buttons in the same order, and words on all of them or on none
  CAROUSEL: (input, files, fields) => {
    const body = readBody(input);
    Object.assign(fields, body.fields);
    const media = ["IMAGE", "VIDEO"].includes(input.headerType) ? MEDIA[input.headerType] : MEDIA.IMAGE;
    const given = Array.isArray(input.cards) ? input.cards.slice(0, MAX_CARDS) : [];
    if (given.length < 2) fields.cards = "Add two cards at least";
    if (input.cards?.length > MAX_CARDS) fields.cards = `${MAX_CARDS} cards at most`;
    const typesOf = (card) => (Array.isArray(card?.buttons) ? card.buttons : []).map((b) => b?.type);
    const types = typesOf(given[0]);
    if (!types.length || types.length > 2 || types.some((t) => !CARD_BUTTONS.includes(t))) fields.cards = "Every card needs one or two buttons";
    else if (given.some((c) => typesOf(c).join() !== types.join())) fields.cards = "Every card needs the same buttons";
    const worded = given.some((c) => text(c?.body));
    const cards = given.map((card, n) => {
      const wrong = readFile(media, files[n]);
      if (wrong) fields[`card${n}.file`] = wrong;
      const words = text(card?.body).replace(/\r\n/g, "\n");
      if (worded && !words) fields[`card${n}.body`] = "Write on every card, or on none";
      else if (words.length > 160) fields[`card${n}.body`] = "160 letters at most";
      else if (/[{}]/.test(words)) fields[`card${n}.body`] = "A card can't have blanks";
      const buttons = (Array.isArray(card?.buttons) ? card.buttons.slice(0, 2) : []).map((b, i) => {
        const { value, error } = readButton(b, 25);
        if (error) fields[`card${n}.button${i}`] = error;
        return value;
      });
      return {
        components: [{ type: "HEADER", format: media === MEDIA.VIDEO ? "VIDEO" : "IMAGE", example: { header_handle: [] } }, words && { type: "BODY", text: words }, { type: "BUTTONS", buttons }].filter(Boolean),
      };
    });
    return [body.component, { type: "CAROUSEL", cards }];
  },
  // a message that opens the catalogue they keep at Meta
  CATALOG: (input, _files, fields) => {
    const body = readBody(input);
    Object.assign(fields, body.fields);
    return [body.component, readFooter(input, fields), { type: "BUTTONS", buttons: [{ type: "CATALOG", text: "View catalog" }] }];
  },
  // a one-time passcode. Meta writes the words
  CODE: (input, _files, fields) => {
    const minutes = Number(input.expires || 0);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 90) fields.expires = "From 1 to 90 minutes";
    const label = text(input.copyText);
    if (label.length > 40) fields.copyText = "40 letters at most";
    return [
      { type: "BODY", add_security_recommendation: input.warn !== false },
      minutes > 0 && { type: "FOOTER", code_expiration_minutes: minutes },
      { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE", ...(label && { text: label }) }] },
    ];
  },
};
const KINDS_OF = { MARKETING: ["", "CAROUSEL", "CATALOG"], UTILITY: [""], AUTHENTICATION: ["CODE"] };
// How long Meta keeps trying, in seconds. An offer's can't be changed for what is sent the way we send
const VALID = { UTILITY: [30, 43200], AUTHENTICATION: [30, 900] };

// The form, as Meta wants it: { value } or { fields: { body: "what is wrong" } }.
// { name, category, kind, language, validity } and, by its kind (KINDS): headerType, header, body, footer,
// examples: ["Asha"], buttons, cards: [{ body, buttons }], warn, expires, copyText.
// files: { mimetype, size } of what is on top, or of each card. Their handles are put in later (samplesOf)
const readTemplate = (input = {}, files = []) => {
  const fields = {};
  const name = text(input.name).toLowerCase().replace(/[\s-]+/g, "_");
  if (!/^[a-z0-9_]{1,512}$/.test(name)) fields.name = "Use English letters, numbers and _ only";
  const kind = input.kind || "";
  if (!CATEGORIES.includes(input.category) || !KINDS_OF[input.category].includes(kind)) return { fields: { ...fields, category: "Choose a type" } };
  if (!LANGUAGES.includes(input.language)) fields.language = "Choose a language";
  const [least, most] = VALID[input.category] || [];
  const validity = input.validity ? Number(input.validity) : 0;
  if (validity && !(Number.isInteger(validity) && validity >= least && validity <= most)) fields.validity = "Choose how long Meta keeps trying";
  const components = KINDS[kind](input, Array.isArray(files) ? files : [], fields).filter(Boolean);
  if (Object.keys(fields).length) return { fields };
  return {
    value: {
      name,
      category: input.category,
      language: input.language,
      ...(kind !== "CODE" && { parameter_format: "POSITIONAL" }),
      ...(validity && { message_send_ttl_seconds: validity }),
      components,
    },
  };
};

// A change of `t`, from the same form: { body: for Meta, blanks: are they others now } or { fields }. Its name
// and language stay, and the category of an approved one
const readChange = (t, input = {}, files = []) => {
  const category = t.status === "APPROVED" ? t.category : input.category;
  const { value, fields } = readTemplate({ ...input, name: t.name, language: t.language, category }, files);
  if (fields) return { fields };
  // no time chosen now, but one before: the time Meta keeps without one
  const validity = value.message_send_ttl_seconds || (t.message_send_ttl_seconds > 0 && { UTILITY: -1, AUTHENTICATION: 600 }[category]);
  const before = view(t);
  const words = value.components.find((c) => c.type === "BODY").text;
  return {
    body: { ...(category !== t.category && { category }), ...(validity && { message_send_ttl_seconds: validity }), components: value.components },
    blanks: category !== "AUTHENTICATION" && [...before.headerVars, ...before.bodyVars].join() !== varsIn(words).join(),
  };
};

// The places of a new template that wait for a file, in the order of the files
const samplesOf = (value) =>
  value.components.flatMap((c) => (c.type === "CAROUSEL" ? c.cards.map((card) => card.components[0]) : c.example?.header_handle ? [c] : [])).map((c) => c.example.header_handle);

const part = (t, type) => (t.components || []).find((c) => String(c.type).toUpperCase() === type);

// The photo, video or PDF on top: { type, url }. Meta gives the one it was approved with, as an address
// that works for some days
const mediaOf = (t) => {
  const { format, example } = part(t, "HEADER") || {};
  return Object.hasOwn(MEDIA, format || "") ? { type: format, url: example?.header_handle?.[0] || "" } : null;
};
const cardsOf = (t) => part(t, "CAROUSEL")?.cards || [];
// All of them: the one on top, or the one of each card
const mediasOf = (t) => (cardsOf(t).length ? cardsOf(t).map(mediaOf) : [mediaOf(t)]).filter(Boolean);
const codeOf = (b) => String([b.example].flat()[0] || ""); // a word, or a list of one
const isCode = (t) => t.category === "AUTHENTICATION";
// Meta's own words for a passcode, should it not send them along
const bodyOf = (t) => part(t, "BODY")?.text || (isCode(t) ? "*{{1}}* is your verification code." : "");
const footerOf = (t) => {
  const { text: words, code_expiration_minutes: minutes } = part(t, "FOOTER") || {};
  return words || (minutes ? `This code expires in ${minutes} minutes.` : "");
};
const buttonsOf = (t) => part(t, "BUTTONS")?.buttons || [];
const CAN_SEND = ["QUICK_REPLY", "URL", "PHONE_NUMBER", "CATALOG", "REQUEST_CONTACT_INFO"];

const PARTS = ["HEADER", "BODY", "FOOTER", "BUTTONS"];
const odd = (of, allowed) => (of.components || []).some((c) => !allowed.includes(String(c.type).toUpperCase()));
const kindOf = (t) => (isCode(t) ? "CODE" : cardsOf(t).length ? "CAROUSEL" : buttonsOf(t).some((b) => b.type === "CATALOG") ? "CATALOG" : "");

// Why one can't be changed, or "". Meta allows it for these only, and takes the whole template again: what
// the form has no place for would be lost
const cannotEdit = (t) => {
  if (["PENDING", "IN_APPEAL"].includes(t.status)) return "Meta is checking it now. You can change it once that is done";
  if (!["APPROVED", "REJECTED", "PAUSED"].includes(t.status)) return "Meta does not let this one be changed";
  const kind = kindOf(t);
  const buttons = buttonsOf(t);
  const header = part(t, "HEADER");
  const strange = (list, allowed) => list.some((b) => !allowed.includes(b.type) || /\{\{/.test(b.url || ""));
  const numbered = varsIn(bodyOf(t)).every((v, i) => v === String(i + 1));
  const fits = {
    "": () => !odd(t, PARTS) && (!header || Boolean(mediaOf(t)) || (header.format === "TEXT" && !varsIn(header.text).length)) && !strange(buttons, ["QUICK_REPLY", "URL", "PHONE_NUMBER", "COPY_CODE", "REQUEST_CONTACT_INFO"]),
    CATALOG: () => !odd(t, ["BODY", "FOOTER", "BUTTONS"]) && buttons.length === 1,
    CAROUSEL: () =>
      !odd(t, ["BODY", "CAROUSEL"]) &&
      cardsOf(t).every((c) => !odd(c, ["HEADER", "BODY", "BUTTONS"]) && ["IMAGE", "VIDEO"].includes(mediaOf(c)?.type) && !varsIn(part(c, "BODY")?.text).length && !strange(buttonsOf(c), CARD_BUTTONS)),
    // Meta gives its button back as an address, which says what it does
    CODE: () => buttons.length === 1 && (buttons[0].otp_type || /otp_type=(\w+)/.exec(buttons[0].url)?.[1] || "COPY_CODE") === "COPY_CODE",
  }[kind];
  const ours = KINDS_OF[t.category]?.includes(kind) && LANGUAGES.includes(t.language) && t.parameter_format !== "NAMED" && numbered && fits();
  return ours ? "" : "It has something the CRM can't change. Change it in Meta's WhatsApp Manager";
};

// Why one can't be sent from here (it was made in Meta's own WhatsApp Manager), or ""
const cannotSend = (t) => {
  if (t.status !== "APPROVED") return "Meta has not approved this template";
  const noFile = (of) => part(of, "HEADER") && part(of, "HEADER").format !== "TEXT" && !mediaOf(of)?.url;
  const special = (of) => buttonsOf(of).some((b) => (b.type === "COPY_CODE" ? !codeOf(b) : !CAN_SEND.includes(b.type)) || /\{\{/.test(b.url || ""));
  const no = isCode(t)
    ? buttonsOf(t).length !== 1 || !["URL", "OTP"].includes(buttonsOf(t)[0].type)
    : odd(t, [...PARTS, "CAROUSEL"]) || noFile(t) || special(t) || cardsOf(t).some((c) => odd(c, PARTS) || noFile(c) || special(c) || varsIn(part(c, "BODY")?.text).length);
  return no ? "This kind of template can only be sent from Meta's WhatsApp Manager" : "";
};
// The same for a campaign and the automatic message: a passcode is one person's own
const cannotSendAlone = (t) => cannotSend(t) || (isCode(t) ? "A passcode is different for each person, so send it by hand" : "");

const buttonView = (b) => ({ type: b.type, text: b.text || "", url: b.url, phone: b.phone_number, ...(b.type === "COPY_CODE" && { code: codeOf(b) }) });
// For the screen
const view = (t) => ({
  id: t.id,
  name: t.name,
  category: t.category,
  kind: kindOf(t),
  language: t.language,
  status: t.status,
  reason: t.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : "",
  quality: t.quality_score?.score || "",
  media: mediaOf(t),
  header: part(t, "HEADER")?.text || "",
  body: bodyOf(t),
  footer: footerOf(t),
  buttons: isCode(t) ? [{ type: "OTP", text: buttonsOf(t)[0]?.text || "Copy code" }] : buttonsOf(t).map(buttonView),
  cards: cardsOf(t).map((c) => ({ media: mediaOf(c), body: part(c, "BODY")?.text || "", buttons: buttonsOf(c).map(buttonView) })),
  examples: (part(t, "BODY")?.example?.body_text && [part(t, "BODY").example.body_text].flat(2)) || (part(t, "BODY")?.example?.body_text_named_params || []).map((p) => p.example),
  headerVars: varsIn(part(t, "HEADER")?.text),
  bodyVars: varsIn(bodyOf(t)),
  validity: Math.max(0, t.message_send_ttl_seconds || 0), // -1 is Meta's 30 days
  warn: part(t, "BODY")?.add_security_recommendation ?? true, // of a passcode
  cannotEdit: cannotEdit(t),
  cannotSend: cannotSend(t),
  cannotSendAlone: cannotSendAlone(t),
});

const fileHeader = (t, { type }, id) => {
  const kind = type.toLowerCase();
  return { type: "header", parameters: [{ type: kind, [kind]: { id, ...(kind === "document" && { filename: `${t.name}.pdf` }) } }] };
};
// The template filled in: { template (for Meta), text (for our list) } or { error }.
// header, body: { "1": "Asha" }. mediaIds: Meta's ids for the files it has (mediasOf), in order (whatsappSend.js)
const fillTemplate = (t, { header = {}, body = {} } = {}, mediaIds = []) => {
  const error = cannotSend(t);
  if (error) return { error };
  const named = t.parameter_format === "NAMED";
  const components = [];
  const lines = [];
  const media = mediaOf(t);
  if (media) components.push(fileHeader(t, media, mediaIds[0]));
  for (const [type, values, words] of [["header", header, part(t, "HEADER")?.text], ["body", body, bodyOf(t)]]) {
    const clean = {};
    for (const name of varsIn(words)) {
      // Meta refuses line breaks inside a blank
      clean[name] = text(values?.[name]).replace(/\s+/g, " ");
      if (!clean[name]) return { error: "Fill in every blank" };
      if (clean[name].length > (isCode(t) ? 15 : 500)) return { error: isCode(t) ? "A passcode can have 15 letters at most" : "That is too long for a blank" };
    }
    const names = Object.keys(clean);
    if (names.length) {
      components.push({
        type,
        // {{1}}, {{2}} go by their order
        parameters: (named ? names : names.sort((a, b) => a - b)).map((n) => ({ type: "text", ...(named && { parameter_name: n }), text: clean[n] })),
      });
      // the button that copies a passcode needs it too
      if (isCode(t)) components.push({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: clean[names[0]] }] });
    }
    if (words) lines.push(fill(words, clean));
  }
  buttonsOf(t).forEach((b, index) => {
    if (b.type === "COPY_CODE") components.push({ type: "button", sub_type: "copy_code", index, parameters: [{ type: "coupon_code", coupon_code: codeOf(b) }] });
    if (b.type === "CATALOG") components.push({ type: "button", sub_type: "CATALOG", index }); // it shows the first product
  });
  const cards = cardsOf(t);
  if (cards.length) components.push({ type: "carousel", cards: cards.map((c, n) => ({ card_index: n, components: [fileHeader(t, mediaOf(c), mediaIds[n])] })) });
  // kept as what comes in is: "[image] the words"
  const kind = cards.length ? "carousel" : media?.type.toLowerCase();
  return { template: { name: t.name, language: { code: t.language }, ...(components.length && { components }) }, text: [kind && `[${kind}]`, lines.join("\n\n")].filter(Boolean).join(" ") };
};

// ---- Meta's own ready templates (the template library), approved without a wait ----

// For the screen. Left out: what needs a form or a file of theirs
const readyView = (list) =>
  list
    .filter((t) => t.category === "UTILITY" && t.body && !/ATTACHMENT/.test(t.usecase || "") && (t.buttons || []).every((b) => ["URL", "PHONE_NUMBER", "QUICK_REPLY"].includes(b.type)))
    .map((t) => ({ id: String(t.id), name: t.name, language: t.language, topic: t.topic || "", header: t.header || "", body: t.body, examples: t.body_params || [], buttons: (t.buttons || []).map(buttonView) }));

// { name, ready, language, buttons: [{ type, url, phone }] }: a copy of Meta's `ready` under their own
// name, with their own website and phone: { value } or { fields }
const readReady = (input = {}) => {
  const fields = {};
  const name = text(input.name).toLowerCase().replace(/[\s-]+/g, "_");
  if (!/^[a-z0-9_]{1,512}$/.test(name)) fields.name = "Use English letters, numbers and _ only";
  if (!/^[a-z0-9_]{1,512}$/.test(text(input.ready))) fields.ready = "Choose a template";
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(text(input.language))) fields.ready = "Choose a template";
  const inputs = (Array.isArray(input.buttons) ? input.buttons.slice(0, MAX_BUTTONS) : []).map((b, i) => {
    const { value, error } = readButton({ ...b, text: "x" });
    if (error) fields[`button${i}`] = error;
    if (!value) return null;
    if (value.type === "URL") return { type: "URL", url: { base_url: value.url } };
    return value.type === "PHONE_NUMBER" ? { type: "PHONE_NUMBER", phone_number: value.phone_number } : { type: value.type };
  });
  if (Object.keys(fields).length) return { fields };
  return { value: { name, language: input.language, category: "UTILITY", library_template_name: input.ready, ...(inputs.length && { library_template_button_inputs: inputs }) } };
};

module.exports = { CATEGORIES, LANGUAGES, readTemplate, readChange, samplesOf, mediasOf, fillTemplate, view, readyView, readReady };

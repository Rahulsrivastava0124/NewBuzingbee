// WhatsApp templates: reading a new one from the form, and filling one in to send it.
// The limits are Meta's (WhatsApp docs, Templates > Components).
const { plainText } = require("../utils/validate");

const CATEGORIES = ["UTILITY", "MARKETING"];
const LANGUAGES = ["en", "en_US", "en_GB", "hi", "bn", "gu", "kn", "ml", "mr", "pa", "ta", "te", "ur"];
const MAX_BUTTONS = 3;

const VAR = /\{\{\s*([^{}\s]+)\s*\}\}/g;
const varsIn = (text) => [...new Set([...String(text || "").matchAll(VAR)].map((m) => m[1]))];
const fill = (text, values) => String(text || "").replace(VAR, (whole, name) => values[name] ?? whole);

const text = (v) => (typeof v === "string" ? plainText(v) : "");

const readButton = (b) => {
  const label = text(b?.text);
  if (!label) return { error: "Write what the button says" };
  if (label.length > 40) return { error: "A button can have 40 letters at most" };
  if (b.type === "QUICK_REPLY") return { value: { type: "QUICK_REPLY", text: label } };
  if (b.type === "URL") {
    let url = null;
    try {
      url = new URL(text(b.url));
    } catch { /* said below */ }
    if (!url || !/^https?:$/.test(url.protocol) || /[{}]/.test(b.url)) return { error: "Enter the full website address, like https://example.com" };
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

// { name, category, language, header, body, footer, examples: ["Asha"], buttons } from the form,
// as Meta wants it: { value } or { fields: { body: "what is wrong" } }
const readTemplate = (input = {}) => {
  const fields = {};
  const name = text(input.name).toLowerCase().replace(/[\s-]+/g, "_");
  if (!/^[a-z0-9_]{1,512}$/.test(name)) fields.name = "Use English letters, numbers and _ only";
  if (!CATEGORIES.includes(input.category)) fields.category = "Choose a type";
  if (!LANGUAGES.includes(input.language)) fields.language = "Choose a language";

  const header = text(input.header);
  if (header.length > 60) fields.header = "60 letters at most";
  else if (/[{}*_~`\n]/.test(header)) fields.header = "Plain words only here";
  const footer = text(input.footer);
  if (footer.length > 60) fields.footer = "60 letters at most";
  else if (/[{}\n]/.test(footer)) fields.footer = "Plain words only here";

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

  const list = Array.isArray(input.buttons) ? input.buttons : [];
  if (list.length > MAX_BUTTONS) fields.buttons = `${MAX_BUTTONS} buttons at most`;
  const buttons = list.slice(0, MAX_BUTTONS).map(readButton);
  buttons.forEach((b, i) => {
    if (b.error) fields[`button${i}`] = b.error;
  });
  if (list.filter((b) => b?.type === "PHONE_NUMBER").length > 1) fields.buttons = "Only one button can call";
  if (Object.keys(fields).length) return { fields };

  const made = buttons.map((b) => b.value);
  return {
    value: {
      name,
      category: input.category,
      language: input.language,
      parameter_format: "POSITIONAL",
      components: [
        header && { type: "HEADER", format: "TEXT", text: header },
        { type: "BODY", text: body, ...(vars.length && { example: { body_text: [examples] } }) },
        footer && { type: "FOOTER", text: footer },
        // Meta wants the quick replies together
        made.length && { type: "BUTTONS", buttons: [...made.filter((b) => b.type === "QUICK_REPLY"), ...made.filter((b) => b.type !== "QUICK_REPLY")] },
      ].filter(Boolean),
    },
  };
};

const part = (t, type) => (t.components || []).find((c) => String(c.type).toUpperCase() === type);

// Why one can't be sent from here (it was made in Meta's own WhatsApp Manager), or ""
const cannotSend = (t) => {
  if (t.status !== "APPROVED") return "Meta has not approved this template";
  const odd = (t.components || []).some((c) => !["HEADER", "BODY", "FOOTER", "BUTTONS"].includes(String(c.type).toUpperCase()));
  const header = part(t, "HEADER");
  const media = header && header.format !== "TEXT";
  const buttons = part(t, "BUTTONS")?.buttons || [];
  const special = buttons.some((b) => !["QUICK_REPLY", "URL", "PHONE_NUMBER"].includes(b.type) || /\{\{/.test(b.url || ""));
  return t.category === "AUTHENTICATION" || odd || media || special ? "This kind of template can only be sent from Meta's WhatsApp Manager" : "";
};

// For the screen
const view = (t) => ({
  id: t.id,
  name: t.name,
  category: t.category,
  language: t.language,
  status: t.status,
  reason: t.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : "",
  header: part(t, "HEADER")?.text || "",
  body: part(t, "BODY")?.text || "",
  footer: part(t, "FOOTER")?.text || "",
  buttons: (part(t, "BUTTONS")?.buttons || []).map((b) => ({ type: b.type, text: b.text })),
  headerVars: varsIn(part(t, "HEADER")?.text),
  bodyVars: varsIn(part(t, "BODY")?.text),
  cannotSend: cannotSend(t),
});

// The template filled in: { template (for Meta), text (for our list) } or { error }.
// header, body: { "1": "Asha" }
const fillTemplate = (t, { header = {}, body = {} } = {}) => {
  const error = cannotSend(t);
  if (error) return { error };
  const named = t.parameter_format === "NAMED";
  const components = [];
  const lines = [];
  for (const [type, values] of [["HEADER", header], ["BODY", body]]) {
    const words = part(t, type)?.text;
    const clean = {};
    for (const name of varsIn(words)) {
      // Meta refuses line breaks inside a blank
      clean[name] = text(values?.[name]).replace(/\s+/g, " ");
      if (!clean[name]) return { error: "Fill in every blank" };
      if (clean[name].length > 500) return { error: "That is too long for a blank" };
    }
    const names = Object.keys(clean);
    if (names.length) {
      components.push({
        type: type.toLowerCase(),
        // {{1}}, {{2}} go by their order
        parameters: (named ? names : names.sort((a, b) => a - b)).map((n) => ({ type: "text", ...(named && { parameter_name: n }), text: clean[n] })),
      });
    }
    if (words) lines.push(fill(words, clean));
  }
  return { template: { name: t.name, language: { code: t.language }, ...(components.length && { components }) }, text: lines.join("\n\n") };
};

module.exports = { CATEGORIES, LANGUAGES, readTemplate, fillTemplate, view };

// Meta's words, as people say them
export const CATEGORY = { UTILITY: "Utility", MARKETING: "Marketing", AUTHENTICATION: "Authentication" };
export const LANGUAGE = {
  en: "English", en_US: "English (US)", en_GB: "English (UK)", hi: "Hindi", bn: "Bengali", gu: "Gujarati", kn: "Kannada", ml: "Malayalam",
  mr: "Marathi", pa: "Punjabi", ta: "Tamil", te: "Telugu", ur: "Urdu",
};
export const plain = (s = "") => (s.charAt(0) + s.slice(1).toLowerCase()).replace(/_/g, " ");
export const TEMPLATE_STATUS = {
  APPROVED: { label: "Approved", color: "success" },
  PENDING: { label: "In review", color: "warning" },
  IN_APPEAL: { label: "In appeal", color: "warning" },
  PAUSED: { label: "Paused", color: "warning" },
  REJECTED: { label: "Rejected", color: "error" },
  DISABLED: { label: "Stopped by Meta", color: "error" },
};
export const templateStatus = (status) => TEMPLATE_STATUS[status] || { label: plain(status), color: "default" };
export const reasonText = (reason) =>
  ({
    ABUSIVE_CONTENT: "Meta does not allow this content",
    PROMOTIONAL: "Meta does not allow this content",
    SCAM: "Meta does not allow this content",
    INVALID_FORMAT: "The format is not right",
    INCORRECT_CATEGORY: "It belongs to another type",
    TAG_CONTENT_MISMATCH: "It belongs to another type or language",
  })[reason] || plain(reason);
export const MESSAGE_STATUS = {
  sent: { label: "Sent", color: "default" },
  delivered: { label: "Delivered", color: "info" },
  read: { label: "Read", color: "success" },
  failed: { label: "Failed", color: "error" },
};
// The server keeps "[image] caption" for what is not text
const KINDS = { image: "Photo", video: "Video", audio: "Voice message", document: "File", sticker: "Sticker", location: "Location", contacts: "Contact", carousel: "Carousel" };
export const messageText = (text) => (text ? text.replace(/^\[(\w+)\]/, (_, kind) => `[${KINDS[kind] || "Something the CRM can't show"}]`) : "Sent outside the CRM");
export const QUALITY = {
  GREEN: "Good",
  YELLOW: "Medium",
  RED: "Low",
};
// Can the number send: what Meta answers, and which part of it a problem is about
export const HEALTH = {
  AVAILABLE: { color: "success", text: "All good. This number can send messages." },
  LIMITED: { color: "warning", text: "This number can send, but with limits. Meta says why:" },
  BLOCKED: { color: "error", text: "This number can't send right now. Meta says why:" },
  unknown: { color: "info", text: "Meta did not say how this number is doing. Try again later." },
};
export const HEALTH_OF = { PHONE_NUMBER: "The number", WABA: "WhatsApp account", BUSINESS: "Your business at Meta", APP: "The CRM's app" };
export const VERTICAL = {
  PROF_SERVICES: "Professional services", RETAIL: "Shopping and retail", APPAREL: "Clothing", AUTO: "Vehicles", BEAUTY: "Beauty, spa and salon",
  EDU: "Education", ENTERTAIN: "Entertainment", EVENT_PLAN: "Events", FINANCE: "Finance and banking", GROCERY: "Food and grocery", GOVT: "Public service",
  HEALTH: "Medical and health", HOTEL: "Hotel and stay", NONPROFIT: "Non-profit", RESTAURANT: "Restaurant", TRAVEL: "Travel and transport",
  ALCOHOL: "Alcoholic drinks", ONLINE_GAMBLING: "Online gaming", PHYSICAL_GAMBLING: "Gaming", OTC_DRUGS: "Medicines", OTHER: "Other",
};
// "TIER_1K" -> "1,000 people"
export const limitText = (tier) => {
  if (!tier) return "";
  if (/UNLIMITED/.test(tier)) return "No limit";
  const [, n, k] = /(\d+)(K?)/.exec(tier) || [];
  return n ? `${(Number(n) * (k ? 1000 : 1)).toLocaleString("en-IN")} people` : "";
};

const VAR = /\{\{\s*([^{}\s]+)\s*\}\}/g;
export const varsIn = (text) => [...new Set([...text.matchAll(VAR)].map((m) => m[1]))];
export const fill = (text, values) => text.replace(VAR, (whole, name) => values[name] || whole);
// Meta wants {{1}}, {{2}}, {{3}} in the order they come. One taken out, and the ones after it numbered again
export const withoutBlank = (text, taken) => text.replace(VAR, (whole, name) => (name === taken ? "" : Number(name) > Number(taken) ? `{{${name - 1}}}` : whole));
// One put in at a place: its number, and the words with the ones after it numbered again
export const withBlank = (text, at) => {
  const n = Math.max(0, ...varsIn(text.slice(0, at)).map(Number).filter(Boolean)) + 1;
  const moved = (part) => part.replace(VAR, (whole, name) => (Number(name) >= n ? `{{${Number(name) + 1}}}` : whole));
  return { n, text: `${moved(text.slice(0, at))}{{${n}}}${moved(text.slice(at))}` };
};
// Typewriter words (1), or a mark (2) round other words (3). Not inside a word: visit_reminder_2 is left alone
export const MARK = /```([^`]+)```|(?<![\p{L}\p{N}])([*_~])(?=\S)([^\n]*?\S)\2(?![\p{L}\p{N}])/gu;
// What is on top of a template
export const TOP = { IMAGE: "Photo", VIDEO: "Video", DOCUMENT: "PDF" };
// The kinds of template that are more than a message with buttons
export const KIND = { CAROUSEL: "Carousel", CATALOG: "Catalog", CODE: "One-time passcode" };
// What a button says when Meta writes it
export const BUTTON_SAYS = { COPY_CODE: "Copy offer code", REQUEST_CONTACT_INFO: "Share contact info", CATALOG: "View catalog", OTP: "Copy code" };
// Meta's words for a passcode, in English. It writes them in the template's own language
export const passcode = ({ warn, expires }) => ({
  body: `*123456* is your verification code.${warn ? " For your security, do not share this code." : ""}`,
  footer: Number(expires) > 0 ? `This code expires in ${expires} minutes.` : "",
});
// A new template that starts as a copy of one. Its photos or file have to be chosen again: Meta wants them each time
const OURS = ["QUICK_REPLY", "URL", "PHONE_NUMBER", "COPY_CODE", "REQUEST_CONTACT_INFO"];
export const copyOf = (t) => ({
  numberId: t.numberId,
  name: `${t.name}_copy`,
  category: t.category,
  kind: t.kind,
  language: t.language,
  headerType: t.cards[0]?.media?.type || t.media?.type || (t.header ? "TEXT" : ""),
  header: t.header,
  body: t.bodyVars.reduce((body, v, i) => body.replaceAll(`{{${v}}}`, `{{${i + 1}}}`), t.body), // one made in Meta can have names there
  examples: t.examples,
  footer: t.footer,
  buttons: t.buttons.filter((b) => OURS.includes(b.type)),
  ...(t.cards.length && { cards: t.cards.map(({ body, buttons }) => ({ body, buttons })) }),
  ...(t.kind === "CODE" && { expires: Number(/\d+/.exec(t.footer)?.[0]) || "", copyText: t.buttons[0].text }),
});
// The same one, to be changed. Its photos or file can stay: was, its place among the ones it has
export const editOf = (t) => {
  const has = ({ media }, was) => (media ? { url: media.url, name: "The one it has now", was } : null);
  return {
    ...copyOf(t),
    editing: t,
    name: t.name,
    validity: t.validity,
    file: has(t, 0),
    ...(t.cards.length && { cards: t.cards.map((c, i) => ({ body: c.body, buttons: c.buttons, file: has(c, i) })) }),
    ...(t.kind === "CODE" && { warn: t.warn }),
  };
};

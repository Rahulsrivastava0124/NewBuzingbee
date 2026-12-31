// Meta's words, as people say them
export const CATEGORY = { UTILITY: "Utility", MARKETING: "Marketing", AUTHENTICATION: "Sign-in code" };
export const LANGUAGE = {
  en: "English", en_US: "English (US)", en_GB: "English (UK)", hi: "Hindi", bn: "Bengali", gu: "Gujarati", kn: "Kannada", ml: "Malayalam",
  mr: "Marathi", pa: "Punjabi", ta: "Tamil", te: "Telugu", ur: "Urdu",
};
const plain = (s = "") => (s.charAt(0) + s.slice(1).toLowerCase()).replace(/_/g, " ");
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
const KINDS = { image: "Photo", video: "Video", audio: "Voice message", document: "File", sticker: "Sticker", location: "Location", contacts: "Contact" };
export const messageText = (text) => (text ? text.replace(/^\[(\w+)\]/, (_, kind) => `[${KINDS[kind] || "Something the CRM can't show"}]`) : "Sent outside the CRM");
export const QUALITY = {
  GREEN: { label: "Good", color: "green" },
  YELLOW: { label: "Medium", color: "amber" },
  RED: { label: "Low", color: "red" },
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

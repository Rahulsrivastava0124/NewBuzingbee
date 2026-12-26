// WhatsApp OTP delivery through authkey.io, plus helpers for enquiry phone verification.
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { getJwtSecret, parseList } = require("../config");

const SEND_URL = "https://api.authkey.io/request";
const SEND_JSON_URL = "https://console.authkey.io/restapi/requestjson.php";
const OTP_TTL_MS = 10 * 60 * 1000;
const TOKEN_TTL = "60m";
const TOKEN_PURPOSE = "enquiry-phone";
// Every WhatsApp message the server sends, each an approved authkey.io template (numeric WID).
// The WID comes from the admin panel (Settings > WhatsApp) if saved there, else the
// environment variable, else the built-in default; a message switched off there is not sent.
const WHATSAPP_MESSAGES = {
  enquiryOtp: {
    label: "Enquiry verification code",
    description: "Code a website visitor enters to verify their phone on the enquiry form",
    variables: "{{1}} code",
    sample: () => ["123456"],
    env: "AUTHKEY_OTP_WID",
    fallback: "55580", // "sent_otp" (Authentication)
  },
  loginOtp: {
    label: "Admin sign-in code",
    description: "Code for signing in to the admin panel with a phone number",
    variables: "{{1}} code",
    sample: () => ["123456"],
    env: "AUTHKEY_LOGIN_OTP_WID",
    fallback: "60080", // "login_otp_1" (Authentication)
  },
  leadAlert: {
    label: "New lead alert",
    description: "Tells the team about a new website enquiry",
    variables: "{{1}} service (website), {{2}} name, {{3}} phone, email, {{4}} budget",
    sample: (name) => ["Test enquiry (BuzingBee)", name, "9999999999, test@example.com", "Not specified"],
    env: "AUTHKEY_LEAD_ALERT_WID",
    fallback: "55801", // "website leads"
  },
  invoice: {
    label: "Invoice",
    description: "Sends the invoice PDF to the client (Send on WhatsApp)",
    variables: "{{1}} name, {{2}} invoice number, {{3}} amount due, {{4}} due date; PDF header",
    document: true,
    sample: (name, due) => [name, "TEST-001", "₹1", due],
    env: "AUTHKEY_INVOICE_WID",
    fallback: "",
  },
  receipt: {
    label: "Payment receipt",
    description: "Sends the receipt PDF after a payment is recorded",
    variables: "{{1}} name, {{2}} amount received, {{3}} invoice number; PDF header",
    document: true,
    sample: (name) => [name, "₹1", "TEST-001"],
    env: "AUTHKEY_RECEIPT_WID",
    fallback: "57429", // "invoice_payment_successful_v2"
  },
  overdue: {
    label: "Payment due reminder",
    description: "Automatic reminder to company clients 3 days before the due date, then 1 and 3 days after",
    variables: "{{1}} name, {{2}} invoice number, {{3}} amount due, {{4}} due date",
    sample: (name, due) => [name, "TEST-001", "₹1", due],
    env: "AUTHKEY_OVERDUE_WID",
    fallback: "",
  },
};
const WHATSAPP_KEYS = Object.keys(WHATSAPP_MESSAGES);

// Saved in the admin panel: { [key]: { enabled, wid } }; loaded on boot and on save
let overrides = {};
const applyWhatsAppOverrides = (saved) => {
  overrides = saved || {};
};
const defaultWid = (key) => process.env[WHATSAPP_MESSAGES[key].env] || WHATSAPP_MESSAGES[key].fallback;
// The message's template, whether or not it is switched on ("" = none)
const templateWid = (key) => overrides[key]?.wid || defaultWid(key);
// The WID to send a message with, or "" when it is switched off or has no template
const widFor = (key) => (overrides[key]?.enabled === false ? "" : templateWid(key));

// Can codes of this kind (enquiryOtp / loginOtp) go out right now?
const isOtpEnabled = (key = "enquiryOtp") => Boolean(process.env.AUTHKEY_API_KEY && widFor(key));

// Sites whose enquiries must carry a verified phone (default: the BuzingBee website only)
const otpRequiredFor = (site) =>
  isOtpEnabled() &&
  parseList(process.env.ENQUIRY_OTP_SITES || "buzingbee").includes(site);

// Indian mobile number as 10 digits; accepts "+91 95079 81942", "09507981942", etc.
const normalizeIndianMobile = (value) => {
  if (typeof value !== "string") return null;
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
};

const generateCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

const hashCode = (phone, code) =>
  crypto.createHmac("sha256", getJwtSecret()).update(`${phone}:${code}`).digest("hex");

const codesMatch = (phone, code, storedHash) => {
  const a = Buffer.from(hashCode(phone, code), "hex");
  const b = Buffer.from(String(storedHash), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Sends an approved WhatsApp template (numeric WID); values[0] fills {{1}}, values[1] {{2}}...
const sendWhatsAppTemplate = async (phone, wid, values = []) => {
  const params = new URLSearchParams({
    authkey: process.env.AUTHKEY_API_KEY,
    mobile: phone,
    country_code: process.env.AUTHKEY_COUNTRY_CODE || "91",
    wid,
  });
  values.forEach((value, i) => params.set(String(i + 1), value));

  const response = await fetch(`${SEND_URL}?${params}`, {
    signal: AbortSignal.timeout(10000),
  });
  const text = await response.text();
  const reply = readAuthkeyReply(text);
  const accepted = reply.ok ?? /submitted successfully/i.test(text);
  if (!response.ok || !accepted || !/submitted successfully/i.test(reply.message || text)) {
    const error = new Error(`authkey.io send failed (${response.status}): ${text.slice(0, 200)}`);
    error.providerMessage = reply.message || `HTTP ${response.status}`;
    throw error;
  }
  // "Submitted" only means authkey.io took it; its reply (with the message id) is what
  // to look up in the authkey.io delivery report when a message never arrives
  console.info(`[whatsapp] template ${wid} to number ending ${String(phone).slice(-4)}: ${text.slice(0, 200)}`);
  return reply;
};

// Sends an approved media template with a document header, e.g. an invoice PDF.
// values[0] fills {{1}}... (keys "1", "2"...: var1/var2 keys are accepted but never delivered);
// file.url must be a public link authkey.io can download.
const sendWhatsAppDocument = async (phone, wid, values, file) => {
  const body = {
    country_code: process.env.AUTHKEY_COUNTRY_CODE || "91",
    mobile: phone,
    wid: String(wid),
    type: "media",
    bodyValues: Object.fromEntries(values.map((v, i) => [String(i + 1), String(v)])),
    headerValues: { headerFileName: file.name, headerData: file.url },
  };
  const response = await fetch(SEND_JSON_URL, {
    method: "POST",
    headers: { Authorization: `Basic ${process.env.AUTHKEY_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const text = await response.text();
  const reply = readAuthkeyReply(text);
  if (!response.ok || !/submitted successfully/i.test(reply.message || text)) {
    const error = new Error(`authkey.io send failed (${response.status}): ${text.slice(0, 200)}`);
    error.providerMessage = reply.message || `HTTP ${response.status}`;
    throw error;
  }
  console.info(`[whatsapp] template ${wid} to number ending ${String(phone).slice(-4)}: ${text.slice(0, 200)}`);
  return reply;
};

// authkey.io answers with JSON. Seen in its log for WhatsApp:
//   {"success":{"whatsapp":true},"message":{"whatsapp":"Submitted Successfully"}}
// Older replies are flat ({"Message":"Submitted Successfully","LogID":"..."}) or plain text.
// Returns { ok, message, logId }; ok is null when the reply doesn't say.
const readAuthkeyReply = (text) => {
  const pick = (v) => (v && typeof v === "object" ? v.whatsapp ?? Object.values(v)[0] : v);
  try {
    const data = JSON.parse(text);
    const ok = pick(data.success);
    return {
      ok: typeof ok === "boolean" ? ok : null,
      message: String(pick(data.message) ?? pick(data.Message) ?? pick(data.error) ?? "").slice(0, 200),
      logId: String(pick(data.LogID) ?? pick(data.logid) ?? pick(data.log_id) ?? "").slice(0, 80),
    };
  } catch {
    return { ok: null, message: String(text).trim().slice(0, 200), logId: "" };
  }
};

// Sends a one-time code; the template's {{1}} is the code
const sendWhatsAppOtp = (phone, code, wid = widFor("enquiryOtp")) => sendWhatsAppTemplate(phone, wid, [code]);

// Returned after an enquiry is saved: lets that visitor (and only for that phone)
// send and check an OTP for this one enquiry.
const issueEnquiryToken = (enquiryId, phone) =>
  jwt.sign({ enquiryId: String(enquiryId), phone, purpose: TOKEN_PURPOSE }, getJwtSecret(), {
    expiresIn: TOKEN_TTL,
  });

// Returns { enquiryId, phone } or null
const readEnquiryToken = (token) => {
  if (typeof token !== "string" || !token || token.length > 1024) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.purpose !== TOKEN_PURPOSE || !payload.enquiryId || !payload.phone) return null;
    return { enquiryId: payload.enquiryId, phone: payload.phone };
  } catch {
    return null;
  }
};

module.exports = {
  OTP_TTL_MS,
  WHATSAPP_MESSAGES,
  WHATSAPP_KEYS,
  applyWhatsAppOverrides,
  defaultWid,
  templateWid,
  widFor,
  isOtpEnabled,
  otpRequiredFor,
  normalizeIndianMobile,
  generateCode,
  hashCode,
  codesMatch,
  sendWhatsAppOtp,
  sendWhatsAppTemplate,
  sendWhatsAppDocument,
  readAuthkeyReply,
  issueEnquiryToken,
  readEnquiryToken,
};

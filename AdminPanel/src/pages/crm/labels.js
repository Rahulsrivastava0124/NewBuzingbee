import { money } from "../finance/format";

export const TEMPERATURES = { hot: "Hot", warm: "Warm", cold: "Cold", "not-qualified": "Not qualified" };
export const TEMPERATURE_COLORS = { hot: "error", warm: "warning", cold: "info", "not-qualified": "default" };
export const STAGES = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  "meeting-booked": "Meeting booked",
  "proposal-sent": "Proposal sent",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};
export const DEAL_STATUSES = { open: "Open", won: "Won", lost: "Lost" };
export const DEAL_COLORS = { open: "default", won: "success", lost: "error" };
export const BUDGET_TYPES = { disclosed: "Disclosed", estimated: "Estimated", unknown: "Unknown" };
export const INTEREST_LEVELS = { high: "High", medium: "Medium", low: "Low" };
export const ACTIVITY_TYPES = {
  call: "Call attempt",
  message: "Message (WhatsApp/SMS)",
  email: "Email",
  conversation: "Conversation (spoke with them)",
  meeting: "Meeting",
  note: "Note",
};

// <input type="datetime-local"> value in local time
export const toInputDateTime = (d) => {
  if (!d) return "";
  const date = new Date(d);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

// A captured SIM call: what happened, detected by the server from the phone's
// call log. Android can't tell a declined outgoing call from one that rang out,
// so both are "Not answered".
export const CALL_RESULTS = {
  connected: { label: "Connected", color: "#15803d" },
  "not-answered": { label: "Not answered", color: "#b45309" },
  missed: { label: "Missed", color: "#b91c1c" },
  rejected: { label: "Declined", color: "#b91c1c" },
  blocked: { label: "Blocked", color: "#64748b" },
};
export const callDuration = (sec = 0) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
export const callDetail = (c) => {
  if (c.result === "rejected") return "incoming call, rejected on the phone";
  if (c.result === "connected" || !c.result) {
    return `${c.direction === "inbound" ? "incoming" : "outgoing"}, ${callDuration(c.durationSec)}`;
  }
  return c.direction === "outbound" ? "outgoing call" : "incoming call";
};

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";

const budgetText = (b) => {
  if (!b || b.type === "unknown" || !b.type) return b?.amount ? money(b.amount) : "Unknown";
  return `${b.amount ? money(b.amount) : "—"} (${BUDGET_TYPES[b.type].toLowerCase()})`;
};

// The summary Anshu sends Ritik once a lead is ready for a discovery call
export const handoverText = (l, { sources, products }) =>
  [
    "LEAD HANDOVER – BUZINGBEE",
    "",
    `Business Name: ${l.businessName}`,
    `Contact Person: ${[l.contactPerson, l.phone, l.email].filter(Boolean).join(" · ") || "—"}`,
    `Industry: ${l.industry || "—"}`,
    `Lead Source: ${sources[l.source] || l.source}`,
    `Required Service: ${(l.services || []).map((s) => products[s] || s).join(", ") || "—"}`,
    `Current Marketing: ${l.currentMarketing || "—"}`,
    `Main Problem: ${l.mainProblem || "—"}`,
    `Budget: ${budgetText(l.budget)}`,
    `Decision Maker: ${l.decisionMaker || "—"}`,
    `Interest: ${INTEREST_LEVELS[l.interest] || "—"}`,
    `Meeting: ${l.meetingAt ? fmtDateTime(l.meetingAt) : "Not booked"}`,
    `Next Action: ${l.nextAction || "—"}`,
  ].join("\n");


// Telecallers: this month in India ("2026-12") and a SIM as "airtel · 98…"
export const thisMonth = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 7);
export const simText = (s) => (s ? [s.label || "SIM", s.number].filter(Boolean).join(" · ") : "Any SIM");

// How a field phone is doing (worked out by the server), and when something last happened on it
export const PHONE_STATUS = {
  ok: { label: "OK", color: "success" },
  attention: { label: "Needs attention", color: "warning" },
  offline: { label: "Offline", color: "error" },
  never: { label: "Not reporting", color: "default" },
  revoked: { label: "Revoked", color: "default" },
};
export const timeAgo = (date) => {
  if (!date) return "Never";
  const mins = Math.round((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return fmtDateTime(date);
};

// The app reports Android's API level (34), not the version people know (Android 14)
export const androidText = (level) => {
  const n = Number(level);
  if (!n) return "";
  return `Android ${n >= 33 ? n - 20 : n >= 31 ? 12 : n >= 28 ? n - 19 : level}`;
};

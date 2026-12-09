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
// Pill colours per stage (text, tint), used in the lead list and side panel
export const STAGE_TONES = {
  new: { fg: "#1d4ed8", bg: "#dbeafe" },
  contacted: { fg: "#7c3aed", bg: "#ede9fe" },
  qualified: { fg: "#0f766e", bg: "#ccfbf1" },
  "meeting-booked": { fg: "#a21caf", bg: "#fae8ff" },
  "proposal-sent": { fg: "#b45309", bg: "#fef3c7" },
  negotiation: { fg: "#c2410c", bg: "#ffedd5" },
  won: { fg: "#15803d", bg: "#dcfce7" },
  lost: { fg: "#b91c1c", bg: "#fee2e2" },
};
// Stages admins add get a colour from this set, by position
const STAGE_PALETTE = [
  { fg: "#0369a1", bg: "#e0f2fe" },
  { fg: "#4d7c0f", bg: "#ecfccb" },
  { fg: "#be185d", bg: "#fce7f3" },
  { fg: "#4338ca", bg: "#e0e7ff" },
  { fg: "#a16207", bg: "#fef9c3" },
  { fg: "#0f766e", bg: "#ccfbf1" },
];
export const stageTone = (value, stageList = []) =>
  STAGE_TONES[value] || STAGE_PALETTE[Math.max(0, stageList.findIndex((s) => s.value === value)) % STAGE_PALETTE.length];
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

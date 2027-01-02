import { money } from "../../utils/format";

export const TEMPERATURES = { hot: "Hot", warm: "Warm", cold: "Cold", "not-qualified": "Not qualified" };
export const BUDGET_TYPES = { disclosed: "Disclosed", estimated: "Estimated", unknown: "Unknown" };
// Where they said yes to offers on WhatsApp
export const YES_WHERE = Object.fromEntries(["On a call", "On WhatsApp", "On a form", "In person"].map((w) => [w, `Yes, ${w[0].toLowerCase()}${w.slice(1)}`]));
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
  connected: { label: "Connected", color: "var(--green)" },
  "not-answered": { label: "Not answered", color: "var(--amber)" },
  missed: { label: "Missed", color: "var(--red)" },
  rejected: { label: "Declined", color: "var(--red)" },
  blocked: { label: "Blocked", color: "#64748b" },
};
export const callDuration = (sec = 0) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
// A day's or a month's calls together
export const talkTime = (sec) => {
  const min = Math.round(sec / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
};
export const callDetail = (c) => {
  if (c.result === "rejected") return "incoming call, rejected on the phone";
  if (c.result === "connected" || !c.result) {
    return `${c.direction === "inbound" ? "incoming" : "outgoing"}, ${callDuration(c.durationSec)}`;
  }
  return c.direction === "outbound" ? "outgoing call" : "incoming call";
};

// 9876543210, +919876543210 -> 98765 43210
export const prettyPhone = (phone = "") => {
  const d = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : phone;
};

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";

const budgetText = (b) => {
  if (!b || b.type === "unknown" || !b.type) return b?.amount ? money(b.amount) : "Unknown";
  return `${b.amount ? money(b.amount) : "—"} (${BUDGET_TYPES[b.type].toLowerCase()})`;
};

// The summary to pass on once a lead is ready for a discovery call
export const handoverText = (l, { sources, products, builtin }) => {
  const line = (key, value) => (builtin(key).removed ? null : `${builtin(key).label}: ${value || "—"}`);
  return [
    "LEAD HANDOVER",
    "",
    line("businessName", l.businessName),
    line("contactPerson", [l.contactPerson, l.phone, l.email].filter(Boolean).join(" · ")),
    line("industry", l.industry),
    line("source", sources[l.source] || l.source),
    line("services", (l.services || []).map((s) => products[s] || s).join(", ")),
    line("currentMarketing", l.currentMarketing),
    line("mainProblem", l.mainProblem),
    line("budget", budgetText(l.budget)),
    line("decisionMaker", l.decisionMaker),
    line("interest", INTEREST_LEVELS[l.interest]),
    line("meetingAt", l.meetingAt ? fmtDateTime(l.meetingAt) : "Not booked"),
    line("nextAction", l.nextAction),
  ]
    .filter((t) => t !== null)
    .join("\n");
};

// Telecallers: this month in India ("2026-12") and a SIM as "airtel · 98…"
export const thisMonth = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 7);
export const simText = (s) => (s ? [s.label || "SIM", s.number].filter(Boolean).join(" · ") : "Any SIM");

// The app reports Android's API level (34), not the version people know (Android 14)
export const androidText = (level) => {
  const n = Number(level);
  if (!n) return "";
  return `Android ${n >= 33 ? n - 20 : n >= 31 ? 12 : n >= 28 ? n - 19 : level}`;
};

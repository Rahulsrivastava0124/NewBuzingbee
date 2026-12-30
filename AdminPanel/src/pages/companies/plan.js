import { useEffect, useState } from "react";
import { Building2, CalendarSync, ClipboardClock, IndianRupee } from "lucide-react";
import { companyAPI } from "../../services/api";
import { dateToApi, fmtDate, toInputDate } from "../finance/format";

const DAY = 86400000;
export const daysLeft = (end, now = Date.now()) => Math.max(0, Math.ceil((new Date(end) - now) / DAY));
// How much of the time from one day to another is over, 0 to 100
export const timeUsed = (from, to, now = Date.now()) => Math.min(100, Math.max(0, ((now - new Date(from)) / (new Date(to) - new Date(from))) * 100));
export const inDays = (n) => new Date(Date.now() + n * DAY);
export const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Whole rupees, as the prices are
export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
export const ago = (date) => {
  if (!date) return "Never";
  const d = Math.floor((Date.now() - new Date(date)) / DAY);
  return d < 1 ? "Today" : d === 1 ? "Yesterday" : d < 30 ? `${d} days ago` : fmtDate(date);
};

// A phone with the app, as the CRM names its state
export const PHONE_STATUS = {
  ok: { label: "OK", color: "success" },
  attention: { label: "Needs attention", color: "warning" },
  offline: { label: "Offline", color: "error" },
  never: { label: "Not reporting", color: "default" },
  revoked: { label: "Revoked", color: "default" },
};
const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";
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

// Money taken by hand: as the form holds it, as the API wants it, and what each way is called
export const newPayment = () => ({ method: "online", reference: "", paidOn: toInputDate() });
export const paymentToApi = (p) => p && { method: p.method, reference: p.method === "online" ? p.reference : "", paidOn: dateToApi(p.paidOn) };
export const PAID_BY = { online: "online", cash: "cash", upi: "UPI", bank: "bank transfer" };

// What a company's state is called, everywhere it is shown
export const STATES = {
  active: { label: "Active", color: "success" },
  trial: { label: "Free trial", color: "info" },
  due: { label: "Renewal due", color: "warning" },
  ended: { label: "Ended", color: "error" },
  paused: { label: "Paused", color: "default" },
};
export const planText = (c) => {
  if (c.plan === "trial") return "Free trial";
  return `Start plan, ${count(c.months, "month")}`;
};

export const sum = (list, get) => list.reduce((s, x) => s + get(x), 0);
const total = (b) => b.total;
// How the CRM is doing as a business: a SummaryCard for each
export const figures = ({ companies: clients, bills, plans }) => {
  const paying = clients.filter((c) => c.plan === "start" && ["active", "due"].includes(c.state));
  const trials = clients.filter((c) => c.state === "trial").length;
  const unpaid = bills.filter((b) => !b.paidOn);
  const month = new Date().toISOString().slice(0, 7);
  const monthly = (c) => c.perMonth + Math.max(0, c.limits.telecallers - plans.start.telecallers) * plans.start.extraTelecaller;
  return [
    { label: "Paying clients", value: paying.length, sub: !clients.length ? "No client yet" : trials ? `And ${trials} on free trial` : "No free trial running", tone: "violet", Icon: Building2 },
    { label: "Plan income a month", value: rupees(sum(paying, monthly)), sub: "Without GST", tone: "blue", Icon: CalendarSync },
    { label: "Received this month", value: rupees(sum(bills.filter((b) => b.paidOn?.startsWith(month)), total)), sub: "With GST", tone: "green", Icon: IndianRupee },
    { label: "Not paid yet", value: rupees(sum(unpaid, total)), sub: unpaid.length ? count(unpaid.length, "bill") : "Nothing to collect", tone: "amber", Icon: ClipboardClock },
  ];
};

export const EMPTY_ORDER = { months: 0, extraTelecallers: 0, telecallerSetup: false, whatsappSetup: false, templates: 0 };
// The bill as the server works it out, so what is shown is always what is charged.
// order: null while there is nothing to bill
export function useQuote(order, companyId) {
  const [state, setState] = useState({ quote: null, error: "" });
  const key = order && JSON.stringify({ ...order, companyId });
  useEffect(() => {
    if (!key) return undefined;
    let live = true;
    const t = setTimeout(() => {
      companyAPI
        .quote(JSON.parse(key))
        .then((r) => live && setState({ quote: r.quote, error: "" }))
        .catch((e) => live && setState({ quote: null, error: e.message }));
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [key]);
  return key ? state : { quote: null, error: "" };
}

// Where owners sign in. The server gives the live address; while developing, the CRM runs
// on this computer (the port is in CRM/vite.config.js).
export const crmUrl = (live) => (import.meta.env.DEV ? "http://admin.crm.localhost:5174" : live);
// What the owner gets when their company is ready
export const welcome = (company, signInUrl) =>
  [
    `Hi ${company.contact.name}, your CRM account for ${company.name} is ready.`,
    "",
    `Sign in: ${signInUrl}`,
    "Enter this mobile number and you will get a code on WhatsApp. There is no password to remember.",
  ].join("\n");
export const waLink = (phone, text) => {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

const shortDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
// Days as they are; 12 weeks as weeks, so the columns stay readable. `keys`: the numbers to add up
export const byTime = (daily, keys) => {
  const size = daily.length > 31 ? 7 : 1;
  return Array.from({ length: Math.ceil(daily.length / size) }, (_, i) => {
    const part = daily.slice(i * size, (i + 1) * size);
    const label = shortDate(part[0].date);
    return {
      label,
      // the last one is still going on
      title: `${size === 1 ? label : `${label} to ${shortDate(part.at(-1).date)}`}${(i + 1) * size >= daily.length ? ", so far" : ""}`,
      ...Object.fromEntries(keys.map((k) => [k, part.reduce((s, d) => s + d[k], 0)])),
    };
  });
};
export const eachText = (days) => (days > 31 ? "each week" : "each day");
// Two charts side by side, one below the other where there is less room
export const TWO = { display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } };

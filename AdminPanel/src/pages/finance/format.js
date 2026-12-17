export const money = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

export const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

export const toInputDate = (d = new Date()) => {
  const date = new Date(d);
  const off = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - off).toISOString().slice(0, 10);
};

export const PAYMENT_METHODS = [
  ["upi", "UPI"],
  ["bank-transfer", "Bank Transfer"],
  ["cash", "Cash"],
  ["card", "Card"],
  ["cheque", "Cheque"],
  ["other", "Other"],
];

export const methodLabel = (m) =>
  PAYMENT_METHODS.find(([v]) => v === m)?.[1] || m;

export const EXPENSE_CATEGORIES = [
  "software",
  "hosting",
  "marketing",
  "salary",
  "freelancer",
  "office",
  "travel",
  "tax",
  "other",
];

export const titleCase = (s = "") =>
  s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");

// Date-only inputs are sent as local noon so the calendar day survives any
// timezone round-trip (midnight UTC would show as the previous day west of UTC).
export const dateToApi = (value) =>
  value ? new Date(`${value}T12:00:00`).toISOString() : undefined;

export const STATUS_COLOR = {
  paid: "success",
  credit: "success",
  partial: "info",
  sent: "info",
  overdue: "error",
  debit: "error",
  draft: "default",
  cancelled: "default",
  pending: "warning",
  approved: "success",
  rejected: "error",
};

// "Due today", "Due in 3 days", "5 days overdue" for a due date.
export const dueLabel = (dueDate, now = new Date()) => {
  if (!dueDate) return "";
  const startOfDay = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
  };
  const days = Math.round((startOfDay(dueDate) - startOfDay(now)) / 86400000);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  if (days === -1) return "1 day overdue";
  return `${Math.abs(days)} days overdue`;
};

// Line item billing: one-time, or a new invoice each month / year for `periods` periods
export const BILLING_OPTIONS = [
  ["one-time", "One-time"],
  ["monthly", "Monthly"],
  ["yearly", "Yearly"],
];
export const isRepeat = (billing) => billing === "monthly" || billing === "yearly";
export const periodWord = (billing, n = 1) =>
  `${billing === "yearly" ? "year" : "month"}${Number(n) === 1 ? "" : "s"}`;
// "Monthly · 2 of 12" for a repeating item, "One-time" otherwise
export const billingText = (item) =>
  isRepeat(item?.billing)
    ? `${item.billing === "yearly" ? "Yearly" : "Monthly"} · ${item.period || 1} of ${item.periods || 1}`
    : "One-time";

// "Rupees Ten Thousand Five Hundred and Paise Fifty Only", Indian grouping (lakh, crore)
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const belowHundred = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const belowThousand = (n) =>
  [n >= 100 && `${ONES[Math.floor(n / 100)]} Hundred`, n % 100 && belowHundred(n % 100)].filter(Boolean).join(" ");
const wholeWords = (n) => {
  if (n === 0) return "Zero";
  const parts = [];
  const crore = Math.floor(n / 1e7);
  if (crore) parts.push(`${wholeWords(crore)} Crore`);
  const lakh = Math.floor((n % 1e7) / 1e5);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  const thousand = Math.floor((n % 1e5) / 1000);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (n % 1000) parts.push(belowThousand(n % 1000));
  return parts.join(" ");
};
export const amountInWords = (amount) => {
  const paise = Math.round((Number(amount) || 0) * 100);
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `Rupees ${wholeWords(rupees)}${rest ? ` and Paise ${belowHundred(rest)}` : ""} Only`;
};

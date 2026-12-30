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

// Date-only inputs are sent as local noon so the calendar day survives any
// timezone round-trip (midnight UTC would show as the previous day west of UTC).
export const dateToApi = (value) =>
  value ? new Date(`${value}T12:00:00`).toISOString() : undefined;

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

// ₹ amount in words, Indian system: 6000 -> "Rupees Six Thousand Only"
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim());
const threeDigits = (n) =>
  [n >= 100 && `${ONES[Math.floor(n / 100)]} Hundred`, twoDigits(n % 100)].filter(Boolean).join(" ");
export const rupeesInWords = (amount) => {
  let n = Math.round(Math.abs(amount || 0));
  if (!n) return "Rupees Zero Only";
  const parts = [];
  for (const [size, name] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]]) {
    if (n >= size) {
      parts.push(`${n >= size * 100 ? threeDigits(Math.floor(n / size)) : twoDigits(Math.floor(n / size))} ${name}`);
      n %= size;
    }
  }
  if (n) parts.push(threeDigits(n));
  return `Rupees ${parts.join(" ")} Only`;
};

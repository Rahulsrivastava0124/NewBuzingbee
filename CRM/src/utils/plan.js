const DAY = 86400000;
export const daysLeft = (end, now = Date.now()) => Math.max(0, Math.ceil((new Date(end) - now) / DAY));
export const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Whole rupees, as the prices are
export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
// What a company's state is called, everywhere it is shown
export const STATES = {
  active: { label: "Active", color: "success" },
  trial: { label: "Free trial", color: "info" },
  due: { label: "Renewal due", color: "warning" },
  ended: { label: "Ended", color: "error" },
  paused: { label: "Paused", color: "default" },
};
export const planText = (c) => {
  if (c.plan === "own") return "Own use";
  if (c.plan === "trial") return "Free trial";
  return `Start plan, ${count(c.months, "month")}`;
};

export const waLink = (phone, text) => {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

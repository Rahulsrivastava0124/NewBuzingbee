const DAY = 86400000;
export const daysLeft = (end, now = Date.now()) => Math.max(0, Math.ceil((new Date(end) - now) / DAY));
// How much of the time from one day to another is over, 0 to 100
export const timeUsed = (from, to, now = Date.now()) => Math.min(100, Math.max(0, ((now - new Date(from)) / (new Date(to) - new Date(from))) * 100));
export const count = (n, word) => `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : "s"}`;
// Whole rupees, as the prices are
export const rupees = (n) => `${n < 0 ? "-" : ""}₹${Math.abs(n || 0).toLocaleString("en-IN")}`;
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
  return `${c.planName} plan, ${count(c.months, "month")}`;
};

// An invoice's GST as a rate, and how the money came in
export const gstRate = (b) => (b.subtotal ? Math.round((b.gst / b.subtotal) * 100) : 0);
export const PAID_BY = { online: "Online", cash: "Cash", upi: "UPI", bank: "Bank transfer" };
// Where to send the money, as far as BuzingBee filled it in (its Settings, Company)
export const payDetails = (s) =>
  [
    ["UPI", s.upiId],
    ["Account name", s.bankAccountNumber && s.bankAccountName],
    ["Bank", s.bankAccountNumber && s.bankName],
    ["Account number", s.bankAccountNumber],
    ["IFSC", s.bankAccountNumber && s.bankIfsc],
  ].filter(([, value]) => value);
// BuzingBee's public number, as on buzingbee.com
export const BUZINGBEE = "+91 73608 79787";
export const BUZINGBEE_EMAIL = "hello@buzingbee.com";

// By the first two digits of a GSTIN
export const STATES_OF_INDIA = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana",
  "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", 10: "Bihar", 11: "Sikkim", 12: "Arunachal Pradesh", 13: "Nagaland",
  14: "Manipur", 15: "Mizoram", 16: "Tripura", 17: "Meghalaya", 18: "Assam", 19: "West Bengal", 20: "Jharkhand", 21: "Odisha",
  22: "Chhattisgarh", 23: "Madhya Pradesh", 24: "Gujarat", 26: "Dadra and Nagar Haveli and Daman and Diu", 27: "Maharashtra",
  29: "Karnataka", 30: "Goa", 31: "Lakshadweep", 32: "Kerala", 33: "Tamil Nadu", 34: "Puducherry",
  35: "Andaman and Nicobar Islands", 36: "Telangana", 37: "Andhra Pradesh", 38: "Ladakh",
};

export const waLink = (phone, text) => {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

// How amounts and dates read in WhatsApp messages to clients: "₹9,000", "20 December 2026"
const rupees = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

const dayMonthYear = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

module.exports = { rupees, dayMonthYear };

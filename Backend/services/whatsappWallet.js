// What is left in a client's Meta wallet, worked out here: Meta tells the balance to no other app. They
// write what Meta shows (Company.metaWallet), and each message Meta charges after that is taken off.
const Company = require("../models/Company");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const { GST_PCT } = require("./crmPlans");
const { currentCompany } = require("../utils/tenant");

// Meta's rupee list for messages to India, from 1 October 2026 and not changed on 1 January 2027. When
// Meta changes it, change it here: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
// ponytail: India only, without the discount for big numbers. Other countries are counted, not priced (`unpriced`)
const RATES = { marketing: 0.8631, marketing_lite: 0.8631, utility: 0.115, authentication: 0.115, "authentication-international": 2.4971, service: 0.115 };
const LOW = 100; // rupees
const MAX = 10000000;
const inIndia = (phone) => /^(91\d{10}|IN\..+)$/.test(phone); // or Meta's id of someone there who hides their number

// From the `pricing` of a status: null when it was free, else { cost } with GST (null: no rate for it here)
const chargeOf = (pricing, phone) => {
  if (pricing?.type !== "regular") return null;
  const rate = inIndia(phone) && Object.hasOwn(RATES, pricing.category) ? RATES[pricing.category] : null;
  return { cost: rate && Math.round(rate * (100 + GST_PCT) * 100) / 10000 };
};

// Meta charges what is delivered, once; delivered and read can both say so
const saveCharge = async (s, at) => {
  if (!["delivered", "read"].includes(s.status) || !s.pricing) return;
  const message = await WhatsAppMessage.findOne({ wamid: s.id }).select("phone").lean();
  const charge = chargeOf(s.pricing, message?.phone || "");
  if (charge) await WhatsAppMessage.updateOne({ wamid: s.id, chargedAt: null }, { $set: { ...charge, chargedAt: at } });
};

const readWallet = async () => {
  const wallet = (await Company.findById(currentCompany()).select("metaWallet").lean())?.metaWallet;
  if (!wallet?.at) return { left: null };
  const [sum] = await WhatsAppMessage.aggregate([
    { $match: { chargedAt: { $gt: wallet.at } } },
    { $group: { _id: null, spent: { $sum: "$cost" }, messages: { $sum: 1 }, unpriced: { $sum: { $cond: [{ $eq: ["$cost", null] }, 1, 0] } } } },
  ]);
  const { spent = 0, messages = 0, unpriced = 0 } = sum || {};
  const left = Math.max(0, Math.floor(wallet.amount - spent));
  return { left, low: left < LOW, amount: wallet.amount, at: wallet.at, byName: wallet.byName, spent: Math.round(spent * 100) / 100, messages, unpriced };
};

// { error } when it isn't an amount
const writeWallet = async (amount, byName) => {
  if (typeof amount !== "number" || !(amount >= 0 && amount <= MAX)) return { error: "Write the balance in rupees" };
  await Company.updateOne({ _id: currentCompany() }, { $set: { metaWallet: { amount: Math.round(amount * 100) / 100, at: new Date(), byName } } });
  return {};
};

// One month's messages day by day (India time), by the day each was sent. month: "2027-01", this one without it
const readSpend = async (month, now = new Date()) => {
  const of = /^20\d\d-(0[1-9]|1[0-2])$/.test(month) ? month : new Date(now.getTime() + 19800000).toISOString().slice(0, 7);
  const from = new Date(`${of}-01T00:00:00+05:30`);
  const [year, m] = of.split("-").map(Number);
  const until = new Date(Date.UTC(year, m, 1) - 19800000);
  const rupee = (paise) => Math.round(paise * 100) / 100;
  const charged = { $ne: [{ $ifNull: ["$chargedAt", null] }, null] };
  const rows = await WhatsAppMessage.aggregate([
    { $match: { at: { $gte: from, $lt: until }, direction: "out", status: { $ne: "failed" } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$at", timezone: "+05:30" } },
        sent: { $sum: 1 },
        charged: { $sum: { $cond: [charged, 1, 0] } },
        spent: { $sum: "$cost" },
        campaigns: { $sum: { $cond: [{ $ne: [{ $ifNull: ["$campaign", null] }, null] }, "$cost", 0] } },
        unpriced: { $sum: { $cond: [{ $and: [charged, { $eq: [{ $ifNull: ["$cost", null] }, null] }] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  const days = rows.map(({ _id, spent, campaigns, ...day }) => ({ day: _id, ...day, spent: rupee(spent), campaigns: rupee(campaigns) }));
  const total = Object.fromEntries(["sent", "charged", "spent", "campaigns", "unpriced"].map((k) => [k, rupee(days.reduce((sum, d) => sum + d[k], 0))]));
  return { month: of, days, total };
};

module.exports = { chargeOf, saveCharge, readWallet, writeWallet, readSpend };

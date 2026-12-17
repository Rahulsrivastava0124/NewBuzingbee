// Run: node controllers/walletEntry.check.js  (no database needed: the models are stubbed)
const assert = require("assert");
const express = require("express");
const LedgerEntry = require("../models/LedgerEntry");
const ExpensePayout = require("../models/ExpensePayout");
const Payment = require("../models/Payment");
const Client = require("../models/Client");
const wallet = require("./walletController");

// fake wallet entries
let entries = [];
const payouts = new Set(["po1"]);
const doc = (e) => ({ ...e, deleteOne: async () => (entries = entries.filter((x) => x._id !== e._id)) });
LedgerEntry.findById = async (id) => {
  const e = entries.find((x) => x._id === id);
  return e ? doc(e) : null;
};
LedgerEntry.find = () => {
  const chain = { sort: () => chain, lean: async () => entries.map((e) => ({ ...e })) };
  return chain;
};
LedgerEntry.aggregate = async () => [];
ExpensePayout.deleteOne = async (q) => payouts.delete(q._id);
Payment.find = () => ({ lean: async () => [{ _id: "pay1", reference: "UTR123456" }] });
Client.distinct = async () => [];

const app = express();
app.use((req, _res, next) => {
  req.admin = { id: "6accce58a1c5368f1a629acd", role: "super" };
  next();
});
app.get("/wallet", wallet.getLedger);
app.delete("/wallet/:id", wallet.deleteManualEntry);

(async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    entries = [
      { _id: "e1", type: "debit", amount: 1000, refType: "payout", refId: "po1", date: new Date("2026-12-01") },
      { _id: "e2", type: "credit", amount: 9000, refType: "payment", refId: "pay1", date: new Date("2026-12-02") },
      { _id: "e3", type: "credit", amount: 50, refType: "expense", refId: "x1", date: new Date("2026-12-03") },
    ];

    // invoice payments carry their transaction number
    let res = await fetch(`${base}/wallet`);
    const body = await res.json();
    assert.strictEqual(body.entries.find((e) => e._id === "e2").reference, "UTR123456");
    assert.strictEqual(body.entries.find((e) => e._id === "e1").reference, undefined);

    // a payout can be removed: the wallet entry and the payout itself
    res = await fetch(`${base}/wallet/e1`, { method: "DELETE" });
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.ok(!entries.some((e) => e._id === "e1"));
    assert.ok(!payouts.has("po1"));

    // entries owned by an invoice or expense must be changed there
    res = await fetch(`${base}/wallet/e2`, { method: "DELETE" });
    assert.strictEqual(res.status, 400);
    assert.ok(entries.some((e) => e._id === "e2"));

    console.log("walletEntry checks passed");
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

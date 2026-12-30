// Run: node controllers/expenseWalletController.check.js  (no database needed)
const assert = require("assert");
const ExpensePayout = require("../models/ExpensePayout");
const Expense = require("../models/Expense");
const { hasWallet, walletSummary, ledgerForPayout, ownLedgerRows } = require("./expenseWalletController");
const { hitsCompanyWallet, canChange, walletOwner, ownScope } = require("./expenseController");

// New expenses: the super admin's are company expenses, everyone else's are personal
assert.strictEqual(walletOwner({ admin: { id: "a1", role: "super" } }), null);
assert.strictEqual(walletOwner({ admin: { id: "a2", role: "admin" } }), "a2");
assert.strictEqual(walletOwner({ admin: { id: "a3", role: "team" } }), "a3");

// Expenses anyone but the super admin sees, in the list and in the dashboard's totals: their own
assert.deepStrictEqual(ownScope({ admin: { id: "a1", role: "super" } }), {});
assert.deepStrictEqual(
  ownScope({ admin: { id: "6accce58a1c5368f1a629acd", role: "team" } }).$or.map((o) => Object.entries(o).map(String)[0]),
  ["spentBy,6accce58a1c5368f1a629acd", "createdBy,6accce58a1c5368f1a629acd"],
);

// Balance = paid - spent: negative means the company owes the person
assert.deepStrictEqual(walletSummary(1500.1, 0), { spent: 1500.1, paid: 0, balance: -1500.1 });
assert.deepStrictEqual(walletSummary(300, 1000), { spent: 300, paid: 1000, balance: 700 });
assert.deepStrictEqual(walletSummary(), { spent: 0, paid: 0, balance: 0 });

// Paying someone is money out of the company wallet, linked back to the payout
const payout = new ExpensePayout({ to: "6accce58a1c5368f1a629acd", amount: 2000 });
const entry = ledgerForPayout(payout, "Rahul Kumar");
assert.strictEqual(entry.type, "debit");
assert.strictEqual(entry.amount, 2000);
assert.strictEqual(entry.refType, "payout");
assert.strictEqual(String(entry.refId), String(payout._id));
assert.match(entry.description, /Rahul Kumar/);

// Own wallet ledger: payouts in, own expenses out, oldest first with running balance
{
  const rows = ownLedgerRows(
    [{ _id: "p1", amount: 1000, paidAt: new Date("2026-03-01"), note: "" }],
    [
      { _id: "e1", title: "Train", vendor: "IRCTC", category: "travel", amount: 400, spentAt: new Date("2026-02-01") },
      { _id: "e2", title: "Lunch", category: "food", amount: 250.5, spentAt: new Date("2026-03-05") },
    ],
  );
  assert.deepStrictEqual(rows.map((r) => [r.type, r.balanceAfter]), [["debit", -400], ["credit", 600], ["debit", 349.5]]);
  assert.strictEqual(rows[0].description, "Train (IRCTC)");
  assert.strictEqual(rows[1].refType, "payout");
}

// A personal client's payment is money in for the admin who manages them
{
  const rows = ownLedgerRows([], [], [
    { _id: "c1", amount: 9000, paidAt: new Date("2026-04-01"), invoice: { number: "INV-1" }, client: { name: "IIGL" } },
  ]);
  assert.deepStrictEqual(rows.map((r) => [r.type, r.refType, r.balanceAfter]), [["credit", "payment", 9000]]);
  assert.strictEqual(rows[0].description, "Payment for INV-1 from IIGL");
}

// Only approved company expenses come out of the company wallet
const admin = "6accce58a1c5368f1a629acd";
assert.strictEqual(hitsCompanyWallet(new Expense({ title: "x", amount: 1 })), true); // older entry, no status
assert.strictEqual(hitsCompanyWallet(new Expense({ title: "x", amount: 1, status: "pending" })), false);
assert.strictEqual(hitsCompanyWallet(new Expense({ title: "x", amount: 1, status: "rejected" })), false);
assert.strictEqual(hitsCompanyWallet(new Expense({ title: "x", amount: 1, status: "cancelled" })), false);
assert.strictEqual(hitsCompanyWallet(new Expense({ title: "x", amount: 1, spentBy: admin, status: "approved" })), false);

// Wallet totals skip anything not approved; older entries without a status still count
assert.deepStrictEqual(Expense.APPROVED, { status: { $nin: ["pending", "rejected", "cancelled"] } });

// Admin/team can only edit or delete while pending; the super admin always can
assert.strictEqual(canChange(false, { status: "pending" }), true);
for (const status of ["approved", "rejected", "cancelled"]) {
  assert.strictEqual(canChange(false, { status }), false);
  assert.strictEqual(canChange(true, { status }), true);
}

// Telecallers are left out, but never money: one with a balance or entries stays listed
const caller = { role: "team", telecaller: { enabled: true } };
assert.deepStrictEqual([hasWallet(caller, 0, 0, 0), hasWallet(caller, 0, 50, 0)], [false, true]);
assert.deepStrictEqual([hasWallet({ role: "team" }, 0, 0, 0), hasWallet({ ...caller, role: "admin" }, 0, 0, 0)], [true, true]);

console.log("expenseWalletController checks passed");

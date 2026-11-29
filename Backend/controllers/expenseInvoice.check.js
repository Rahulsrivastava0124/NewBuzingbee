// Run: node controllers/expenseInvoice.check.js  (no database needed: the models are stubbed)
const assert = require("assert");
const express = require("express");
const Expense = require("../models/Expense");
const ExpenseInvoice = require("../models/ExpenseInvoice");
const LedgerEntry = require("../models/LedgerEntry");
const { uploadInvoice } = require("../middleware/uploadMiddleware");
const expense = require("./expenseController");

const OWNER = "6accce58a1c5368f1a629acd";
const OTHER = "6accce58a1c5368f1a629ace";

// one expense in a fake store; findOne honours the owner scope the controller passes
let row;
let stored = null;
const matchesScope = (q) =>
  String(q._id) === String(row._id) &&
  (!q.$or || q.$or.some((c) => String(c.spentBy || c.createdBy) === String(row.spentBy)));
Expense.findOne = async (q) => (matchesScope(q) ? row : null);
ExpenseInvoice.findOneAndUpdate = async (_q, doc) => {
  stored = doc;
};
ExpenseInvoice.findOne = async () => stored;
ExpenseInvoice.deleteMany = async () => {
  stored = null;
};
LedgerEntry.deleteMany = async () => {};
LedgerEntry.findOneAndUpdate = async () => {};

const app = express();
app.use((req, _res, next) => {
  const [id, role] = String(req.headers["x-as"] || "").split(":");
  req.admin = { id, role };
  next();
});
app.get("/e/:id/invoice", expense.getExpenseInvoice);
app.post("/e/:id/invoice", uploadInvoice("invoice"), expense.uploadExpenseInvoice);
app.delete("/e/:id/invoice", expense.deleteExpenseInvoice);
app.put("/e/:id", express.json(), expense.updateExpense);

const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");
const HTML = Buffer.from("<html><script>alert(1)</script></html>");

const upload = (base, as, bytes, type, name) => {
  const form = new FormData();
  form.append("invoice", new Blob([bytes], { type }), name);
  return fetch(`${base}/e/${row._id}/invoice`, { method: "POST", headers: { "x-as": as }, body: form });
};

(async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const reset = (status) => {
    row = new Expense({ title: "Domain", amount: 250, spentBy: OWNER, createdBy: OWNER, status });
    row.save = async () => row;
    stored = null;
  };
  try {
    // owner uploads a PDF to their pending expense; the name is cleaned
    reset("pending");
    let res = await upload(base, `${OWNER}:admin`, PDF, "application/pdf", "bill <1>.pdf");
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.strictEqual(row.invoice.mimetype, "application/pdf");
    assert.strictEqual(row.invoice.filename, "bill _1_.pdf");
    assert.strictEqual(row.invoice.size, PDF.length);

    // and can read it back, sent inline and never cached
    res = await fetch(`${base}/e/${row._id}/invoice`, { headers: { "x-as": `${OWNER}:admin` } });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("content-type"), "application/pdf");
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.deepStrictEqual(Buffer.from(await res.arrayBuffer()), PDF);

    // someone else can't see it
    res = await fetch(`${base}/e/${row._id}/invoice`, { headers: { "x-as": `${OTHER}:admin` } });
    assert.strictEqual(res.status, 404);

    // a file that only claims to be a PDF is refused
    res = await upload(base, `${OWNER}:admin`, HTML, "application/pdf", "x.pdf");
    assert.strictEqual(res.status, 400);

    // too big is refused
    res = await upload(base, `${OWNER}:admin`, Buffer.concat([PDF, Buffer.alloc(9 * 1024 * 1024)]), "application/pdf", "big.pdf");
    assert.strictEqual(res.status, 400);
    assert.match((await res.json()).message, /8 MB/);

    // once approved, only the super admin may change it
    reset("approved");
    res = await upload(base, `${OWNER}:admin`, PDF, "application/pdf", "a.pdf");
    assert.strictEqual(res.status, 400);
    res = await upload(base, `${OTHER}:super`, PDF, "application/pdf", "a.pdf");
    assert.strictEqual(res.status, 200);

    // removing clears the file and the details
    res = await fetch(`${base}/e/${row._id}/invoice`, { method: "DELETE", headers: { "x-as": `${OTHER}:super` } });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(row.invoice, null);
    assert.strictEqual(stored, null);

    // approved expense: the super admin may change only the amount and who paid it
    const put = (as, body) =>
      fetch(`${base}/e/${row._id}`, {
        method: "PUT",
        headers: { "x-as": as, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    reset("approved");
    res = await put(`${OTHER}:super`, { title: "Changed", note: "x", vendor: "y", amount: 300, paidFrom: "company" });
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.strictEqual(row.title, "Domain"); // other fields untouched
    assert.strictEqual(row.note, "");
    assert.strictEqual(row.amount, 300);
    assert.strictEqual(row.spentBy, null); // moved to the company wallet
    assert.strictEqual(row.status, "approved");
    res = await put(`${OTHER}:super`, { paidFrom: "mine" });
    assert.strictEqual(String(row.spentBy), OWNER); // back to the person who entered it
    res = await put(`${OTHER}:super`, { amount: 0 });
    assert.strictEqual(res.status, 400);
    res = await put(`${OTHER}:super`, { paidFrom: "someone-else" });
    assert.strictEqual(res.status, 400);
    // admin/team still can't touch it once approved
    res = await put(`${OWNER}:admin`, { amount: 1 });
    assert.strictEqual(res.status, 400);

    // custom categories: tidied and lower-cased; empty means "other"; junk is refused
    assert.strictEqual(expense.cleanCategory("  Domain   Renewal "), "domain renewal");
    assert.strictEqual(expense.cleanCategory("hosting"), "hosting");
    assert.strictEqual(expense.cleanCategory(""), "other");
    assert.strictEqual(expense.cleanCategory(undefined), "other");
    assert.strictEqual(expense.cleanCategory("   "), null);
    assert.strictEqual(expense.cleanCategory("x".repeat(41)), null);
    assert.strictEqual(expense.cleanCategory({ $ne: 1 }), null);
    assert.strictEqual(new Expense({ title: "t", amount: 1, category: "Courier" }).validateSync(), undefined);

    console.log("expenseInvoice checks passed");
  } finally {
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

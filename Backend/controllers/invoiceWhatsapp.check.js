// Run: node controllers/invoiceWhatsapp.check.js  (no database, storage or authkey.io needed: all stubbed)
const assert = require("assert");
const express = require("express");
const Client = require("../models/Client");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const storage = require("../services/storageService");

// stubs set before the controller reads them
const stored = [];
storage.uploadSharedFile = async (buffer, folder, name, type) => {
  stored.push({ buffer, folder, name, type });
  return `https://files.example/${folder}/abc/${name}`;
};
process.env.AUTHKEY_API_KEY = "test-key";
process.env.AUTHKEY_INVOICE_WID = "57500";
const { sendInvoiceWhatsApp } = require("./invoiceController");
const { uploadDocument } = require("../middleware/uploadMiddleware");

Client.distinct = async () => [];
let invoice;
Invoice.findOne = () => ({ populate: async () => invoice });
const PAYMENT = "6b13b81a0a0bd9aeb8abc170";
Payment.findOne = (q) => ({
  lean: async () =>
    String(q._id) === PAYMENT ? { amount: 9000, paidAt: new Date("2026-12-09T10:00:00+05:30") } : null,
});

const realFetch = fetch;
let sent = null;
let reply = '{"status":"Success","LogID":"x1","Message":"Submitted Successfully"}';
global.fetch = async (url, init) => {
  if (!String(url).includes("authkey.io")) return realFetch(url, init);
  sent = { url, init, body: JSON.parse(init.body) };
  return new Response(reply, { status: 200 });
};

const app = express();
app.use((req, _res, next) => {
  req.admin = { id: "6accce58a1c5368f1a629acd", role: "super" };
  next();
});
app.post("/i/:id/whatsapp", uploadDocument("file", "Invoice PDF"), sendInvoiceWhatsApp);

const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

(async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (bytes, type, payment) => {
    const form = new FormData();
    if (payment) form.append("payment", payment);
    form.append("file", new Blob([bytes], { type }), "x.pdf");
    return realFetch(`${base}/i/6b13b81a0a0bd9aeb8abc169/whatsapp`, { method: "POST", body: form });
  };
  try {
    invoice = {
      number: "INV-2026-0008",
      status: "sent",
      total: 10000,
      amountPaid: 1000,
      dueDate: new Date("2026-12-20T00:00:00+05:30"),
      client: { name: "Rahul", company: "IIGL", phone: "+91 95079 81942" },
    };

    // the PDF is stored, then the template goes out with values from the saved invoice
    let res = await post(PDF, "application/pdf");
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.match((await res.json()).message, /••••••1942/);
    assert.strictEqual(stored[0].folder, "invoices");
    assert.strictEqual(stored[0].name, "invoice_INV-2026-0008.pdf");
    assert.strictEqual(sent.url, "https://console.authkey.io/restapi/requestjson.php");
    assert.strictEqual(sent.init.headers.Authorization, "Basic test-key");
    assert.deepStrictEqual(sent.body, {
      country_code: "91",
      mobile: "9507981942",
      wid: "57500",
      type: "media",
      bodyValues: { 1: "Rahul", 2: "INV-2026-0008", 3: "₹9,000", 4: "20 December 2026" },
      headerValues: {
        headerFileName: "invoice_INV-2026-0008.pdf",
        headerData: "https://files.example/invoices/abc/invoice_INV-2026-0008.pdf",
      },
    });

    // a receipt: template 57429 with the name, that payment's amount and the invoice number
    res = await post(PDF, "application/pdf", PAYMENT);
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.match((await res.json()).message, /^Receipt sent/);
    assert.strictEqual(sent.body.wid, "57429");
    assert.deepStrictEqual(sent.body.bodyValues, { 1: "Rahul", 2: "₹9,000", 3: "INV-2026-0008" });
    // a payment that isn't on this invoice (or isn't an id) sends nothing
    sent = null;
    res = await post(PDF, "application/pdf", "6b13b81a0a0bd9aeb8abc999");
    assert.strictEqual(res.status, 404);
    res = await post(PDF, "application/pdf", "nope");
    assert.strictEqual(res.status, 400);
    assert.strictEqual(sent, null);

    // an image is not an invoice PDF
    sent = null;
    res = await post(PNG, "image/png");
    assert.strictEqual(res.status, 400);
    assert.strictEqual(sent, null);

    // no usable mobile, or a cancelled invoice: nothing is sent
    invoice.client.phone = "12345";
    res = await post(PDF, "application/pdf");
    assert.strictEqual(res.status, 400);
    invoice.client.phone = "9507981942";
    invoice.status = "cancelled";
    res = await post(PDF, "application/pdf");
    assert.strictEqual(res.status, 400);
    assert.strictEqual(sent, null);
    invoice.status = "sent";

    // authkey.io refusing it shows its reason
    reply = '{"status":"Fail","Message":"Invalid template"}';
    res = await post(PDF, "application/pdf");
    assert.strictEqual(res.status, 502);
    assert.match((await res.json()).message, /Invalid template/);

    // someone who can't see the invoice gets a 404
    invoice = null;
    res = await post(PDF, "application/pdf");
    assert.strictEqual(res.status, 404);

    console.log("invoiceWhatsapp checks passed");
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

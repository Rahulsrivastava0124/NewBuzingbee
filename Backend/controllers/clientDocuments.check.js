// Run: node controllers/clientDocuments.check.js  (no database needed: the models are stubbed)
const assert = require("assert");
const express = require("express");
const Client = require("../models/Client");
const ClientDocument = require("../models/ClientDocument");
const { uploadDocument } = require("../middleware/uploadMiddleware");
const client = require("./clientController");

const OWNER = "6accce58a1c5368f1a629acd";
const OTHER = "6accce58a1c5368f1a629ace";

// one client in a fake store; only its owner's scope (which names the owner id) finds it
let row;
const files = new Map();
Client.findOne = (q) => {
  const found = String(q._id) === String(row._id) && JSON.stringify(q).includes(OWNER) ? row : null;
  const p = Promise.resolve(found);
  p.populate = () => p;
  return p;
};
let updated = null;
Client.findOneAndUpdate = (_q, data) => {
  updated = data;
  const p = Promise.resolve(row);
  p.populate = () => p;
  return p;
};
Client.create = async (doc) => ({ ...doc, populate: async function () { return this; } });
ClientDocument.create = async (doc) => {
  const _id = new (require("mongoose").Types.ObjectId)();
  files.set(String(_id), { ...doc, _id });
  return { _id };
};
ClientDocument.findOne = async (q) => files.get(String(q._id)) || null;
ClientDocument.deleteOne = async (q) => files.delete(String(q._id));

const app = express();
app.use((req, _res, next) => {
  const [id, role] = String(req.headers["x-as"] || "").split(":");
  req.admin = { id, role };
  next();
});
app.get("/c/:id", client.getClient);
app.put("/c/:id", express.json(), client.updateClient);
app.post("/c", express.json(), client.createClient);
app.post("/c/:id/documents", uploadDocument("file", "File"), client.uploadDocument);
app.get("/c/:id/documents/:docId", client.getDocument);
app.delete("/c/:id/documents/:docId", client.deleteDocument);

const PDF = Buffer.from("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const HTML = Buffer.from("<html><script>alert(1)</script></html>");

(async () => {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const as = (who) => ({ "x-as": `${who}:admin` });
  const upload = (who, bytes, type, name, kind) => {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type }), name);
    if (kind) form.append("kind", kind);
    return fetch(`${base}/c/${row._id}/documents`, { method: "POST", headers: as(who), body: form });
  };
  const json = (method, path, body) =>
    fetch(`${base}${path}`, { method, headers: { ...as(OWNER), "Content-Type": "application/json" }, body: JSON.stringify(body) });
  try {
    row = new Client({ name: "Jai", createdBy: OWNER });
    row.save = async () => row;

    // the signed agreement goes up, cleaned name, listed on the client
    let res = await upload(OWNER, PDF, "application/pdf", "agreement <signed>.pdf", "agreement");
    assert.strictEqual(res.status, 201, await res.clone().text());
    const body = await res.json();
    assert.strictEqual(body.document.kind, "agreement");
    assert.strictEqual(body.document.filename, "agreement _signed_.pdf");
    assert.strictEqual(row.documents.length, 1);
    const docId = String(row.documents[0]._id);

    // owner reads it back, private and never cached
    res = await fetch(`${base}/c/${row._id}/documents/${docId}`, { headers: as(OWNER) });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("content-type"), "application/pdf");
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.deepStrictEqual(Buffer.from(await res.arrayBuffer()), PDF);

    // someone outside the client's scope can't read, add or remove
    res = await fetch(`${base}/c/${row._id}/documents/${docId}`, { headers: as(OTHER) });
    assert.strictEqual(res.status, 404);
    res = await upload(OTHER, PDF, "application/pdf", "x.pdf", "proposal");
    assert.strictEqual(res.status, 404);
    res = await fetch(`${base}/c/${row._id}/documents/${docId}`, { method: "DELETE", headers: as(OTHER) });
    assert.strictEqual(res.status, 404);

    // a file that only claims to be a PDF is refused; an "image" must be a picture
    res = await upload(OWNER, HTML, "application/pdf", "x.pdf", "proposal");
    assert.strictEqual(res.status, 400);
    res = await upload(OWNER, PDF, "application/pdf", "logo.pdf", "image");
    assert.strictEqual(res.status, 400);
    res = await upload(OWNER, PNG, "image/png", "logo.png", "image");
    assert.strictEqual(res.status, 201);
    // each slot takes only its own file type, and agreement / proposal / logo hold one file
    res = await upload(OWNER, PNG, "image/png", "agreement.png", "agreement");
    assert.strictEqual(res.status, 400, "agreement must be a PDF");
    res = await upload(OWNER, PDF, "application/pdf", "agreement-2.pdf", "agreement");
    assert.strictEqual(res.status, 400, "only one signed agreement");
    res = await upload(OWNER, PNG, "image/png", "logo-2.png", "image");
    assert.strictEqual(res.status, 400, "only one logo");
    // unknown kinds are filed as "other"
    res = await upload(OWNER, PDF, "application/pdf", "misc.pdf", "weird");
    assert.strictEqual((await res.json()).document.kind, "other");
    assert.strictEqual(row.documents.length, 3);

    // removing drops both the entry and the bytes
    res = await fetch(`${base}/c/${row._id}/documents/${docId}`, { method: "DELETE", headers: as(OWNER) });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(row.documents.length, 2);
    assert.ok(!files.has(docId));

    // admin/team assign only to themselves or the company; a manager already set may stay
    row.managedBy = null;
    res = await json("PUT", `/c/${row._id}`, { managedBy: OTHER });
    assert.strictEqual(res.status, 400, "admin can't hand a client to someone else");
    res = await json("PUT", `/c/${row._id}`, { managedBy: OWNER });
    assert.strictEqual(res.status, 200, "admin can manage it themselves");
    res = await json("PUT", `/c/${row._id}`, { managedBy: "" });
    assert.strictEqual(res.status, 200, "admin can leave it with the company");
    row.managedBy = OTHER;
    res = await json("PUT", `/c/${row._id}`, { managedBy: OTHER });
    assert.strictEqual(res.status, 200, "an existing manager may stay");
    delete row.managedBy;

    // the new billing fields are saved; bad GSTIN / PAN / PIN are refused before saving
    res = await json("PUT", `/c/${row._id}`, { billingName: " Jai Traders Pvt Ltd ", state: "Bihar", pincode: "800001", pan: "abcde1234f" });
    assert.strictEqual(res.status, 200, await res.clone().text());
    assert.strictEqual(updated.billingName, "Jai Traders Pvt Ltd");
    assert.strictEqual(updated.pincode, "800001");
    assert.strictEqual(updated.pan, "ABCDE1234F");
    for (const bad of [
      { pincode: "8000" }, { pan: "ABC123" }, { gstin: "22AAAAA0000" }, { name: "" }, { phone: "" }, { company: " " },
      { email: "not-an-email" }, { phone: "12345" }, { website: "not a site" }, { designation: "x".repeat(151) },
    ]) {
      updated = null;
      res = await json("PUT", `/c/${row._id}`, bad);
      assert.strictEqual(res.status, 400, JSON.stringify(bad));
      assert.strictEqual(updated, null);
    }
    const valid = { name: "X", email: "x@jai.in", phone: "+91 98765 43210", company: "Jai Traders" };
    res = await json("POST", "/c", { ...valid, gstin: "22AAAAA0000A1Z5", website: "jai.in" });
    assert.strictEqual(res.status, 201, await res.clone().text());
    assert.strictEqual((await res.json()).client.phone, "9876543210", "phone saved as 10 digits");
    // a new client needs every required field
    for (const k of Object.keys(valid)) {
      res = await json("POST", "/c", { ...valid, [k]: "" });
      assert.strictEqual(res.status, 400, `${k} is required`);
    }

    console.log("clientDocuments checks passed");
  } finally {
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

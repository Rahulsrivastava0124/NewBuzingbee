const Client = require("../models/Client");
const ClientDocument = require("../models/ClientDocument");
const Invoice = require("../models/Invoice");
const Payment = require("../models/Payment");
const Admin = require("../models/Admin");
const mongoose = require("mongoose");
const { invoiceScope, clientScope, clientEditScope } = require("../utils/billingScope");
const { errorDetail } = require("../utils/errors");
const { syncClientPayments } = require("../utils/paymentLedger");
const { normalizeIndianMobile } = require("../utils/whatsappOtp");

const fail = (res, message, error, code = 500) =>
  res.status(code).json({ success: false, message, error: errorDetail(error) });

const FIELDS = [
  "name",
  "designation",
  "email",
  "phone",
  "company",
  "billingName",
  "website",
  "address",
  "city",
  "state",
  "pincode",
  "gstin",
  "pan",
  "notes",
];

const pick = (body) => {
  const out = {};
  FIELDS.forEach((k) => {
    if (body[k] !== undefined) out[k] = String(body[k] ?? "").trim();
  });
  if (body.managedBy !== undefined) out.managedBy = body.managedBy || null;
  if (body.personal !== undefined) out.personal = body.personal === true;
  return out;
};

// A personal client needs an owner; default it to whoever is saving it.
// Only admin/team members can mark clients personal, not the super admin.
const ownPersonal = (data, req) => {
  if (req.admin?.role === "super") delete data.personal;
  if (data.personal && !data.managedBy) data.managedBy = req.admin.id;
  return data;
};

// A user without the "Company clients" or "Personal clients" switch may not save that kind
const kindNotAllowed = (data, req, creating) => {
  if (req.admin?.role === "super") return null;
  if (!creating && data.personal === undefined) return null;
  const personal = data.personal === true;
  if (personal && !Admin.can(req.admin, "personalClients")) return "You don't have access to personal clients";
  if (!personal && !Admin.can(req.admin, "companyClients")) return "You don't have access to company clients";
  return null;
};

// Must be filled in on every client (the add form marks them with a red *)
const REQUIRED = {
  name: "Contact name",
  email: "Email",
  phone: "Phone",
  company: "Company / brand name",
};
const MAX_LENGTH = { address: 500, notes: 2000 };
// Format checks; empty passes here (REQUIRED decides what may be empty)
const FORMATS = {
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email, like name@company.com"],
  phone: [/^[6-9]\d{9}$/, "Phone should be a 10-digit Indian mobile number"],
  website: [/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i, "Enter a valid website, like https://example.com"],
  gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "GSTIN should be 15 characters, like 22AAAAA0000A1Z5"],
  pan: [/^[A-Z]{5}\d{4}[A-Z]$/, "PAN should be 10 characters, like ABCDE1234F"],
  pincode: [/^\d{6}$/, "PIN code should be 6 digits"],
};

// Tidies the values (ids upper case, phone as 10 digits) and returns the first problem,
// or null. A new client needs every REQUIRED field; an edit may not empty one it sends.
const validateClient = (data, creating) => {
  if (data.gstin) data.gstin = data.gstin.toUpperCase();
  if (data.pan) data.pan = data.pan.toUpperCase();
  if (data.phone) data.phone = normalizeIndianMobile(data.phone) || data.phone;
  for (const [k, label] of Object.entries(REQUIRED)) {
    if ((creating || data[k] !== undefined) && !data[k]) return `${label} is required`;
  }
  for (const [k, value] of Object.entries(data)) {
    if (typeof value === "string" && value.length > (MAX_LENGTH[k] || 150)) {
      return `${REQUIRED[k] || k} is too long`;
    }
  }
  for (const [k, [rx, message]] of Object.entries(FORMATS)) {
    if (data[k] && !rx.test(data[k])) return message;
  }
  return null;
};

const MANAGER_FIELDS = "username email";

// Returns an error message when the chosen manager is not allowed.
// Super admin: any real admin account. Admin/team: only themselves or the company
// (no manager); a client someone else already manages may keep that manager.
const validateManager = async (managedBy, req, current = null) => {
  if (!managedBy) return null;
  if (req.admin?.role !== "super") {
    const mine = String(managedBy) === String(req.admin?.id);
    const unchanged = current && String(managedBy) === String(current);
    return mine || unchanged ? null : "You can assign a client only to yourself or the company";
  }
  if (!mongoose.isValidObjectId(managedBy)) return "Choose a valid team member";
  const manager = await Admin.findById(managedBy).select("role").lean();
  if (!manager) return "That team member no longer exists";
  if (manager.role === "super" && req.admin?.role !== "super") return "Choose a valid team member";
  return null;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getClients = async (req, res) => {
  try {
    const { search, managedBy } = req.query;
    const query = { $and: [await clientScope(req)] };
    // managedBy: a team member id, "me", or "none" for unassigned clients
    if (managedBy === "none") query.managedBy = null;
    else if (managedBy === "me") query.managedBy = req.admin?.id;
    else if (managedBy && mongoose.isValidObjectId(managedBy)) {
      query.managedBy = managedBy;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(String(search)), "i");
      query.$and.push({ $or: [{ name: rx }, { company: rx }, { billingName: rx }, { email: rx }, { phone: rx }] });
    }
    const clients = await Client.find(query)
      .populate("managedBy", MANAGER_FIELDS)
      .sort({ createdAt: -1 });

    // Attach billing totals per client (only bills the viewer can see)
    const scope = await invoiceScope(req);
    const totals = await Invoice.aggregate([
      { $match: { ...scope, status: { $nin: ["cancelled", "draft"] } } },
      {
        $group: {
          _id: "$client",
          invoiced: { $sum: "$total" },
          paid: { $sum: "$amountPaid" },
          invoices: { $sum: 1 },
        },
      },
    ]);
    const byClient = new Map(totals.map((t) => [String(t._id), t]));

    // Earliest unpaid due date per client (drives the "Next due" column)
    const dues = await Invoice.aggregate([
      {
        $match: {
          ...scope,
          status: { $nin: ["cancelled", "draft"] },
          $expr: { $gt: ["$total", "$amountPaid"] },
        },
      },
      { $sort: { dueDate: 1 } },
      {
        $group: {
          _id: "$client",
          dueDate: { $first: "$dueDate" },
          invoiceId: { $first: "$_id" },
          number: { $first: "$number" },
          amount: { $first: { $subtract: ["$total", "$amountPaid"] } },
          overdueCount: {
            $sum: { $cond: [{ $lt: ["$dueDate", new Date()] }, 1, 0] },
          },
        },
      },
    ]);
    const dueByClient = new Map(dues.map((d) => [String(d._id), d]));
    const data = clients.map((c) => {
      const t = byClient.get(String(c._id));
      const invoiced = t?.invoiced || 0;
      const paid = t?.paid || 0;
      return {
        ...c.toObject(),
        invoiced,
        paid,
        outstanding: Math.max(invoiced - paid, 0),
        invoiceCount: t?.invoices || 0,
        nextDue: dueByClient.has(String(c._id))
          ? {
              invoiceId: dueByClient.get(String(c._id)).invoiceId,
              number: dueByClient.get(String(c._id)).number,
              dueDate: dueByClient.get(String(c._id)).dueDate,
              amount: dueByClient.get(String(c._id)).amount,
              overdueCount: dueByClient.get(String(c._id)).overdueCount,
            }
          : null,
      };
    });

    return res.json({ success: true, total: data.length, clients: data });
  } catch (error) {
    return fail(res, "Failed to fetch clients", error);
  }
};

const createClient = async (req, res) => {
  try {
    const data = ownPersonal(pick(req.body), req);
    const denied = kindNotAllowed(data, req, true);
    if (denied) return res.status(403).json({ success: false, message: denied });
    const invalid = validateClient(data, true) || (await validateManager(data.managedBy, req));
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }
    const created = await Client.create({ ...data, createdBy: req.admin.id });
    const client = await created.populate("managedBy", MANAGER_FIELDS);
    return res.status(201).json({ success: true, client });
  } catch (error) {
    return fail(res, "Failed to create client", error);
  }
};

const updateClient = async (req, res) => {
  try {
    const data = ownPersonal(pick(req.body), req);
    const denied = kindNotAllowed(data, req, false);
    if (denied) return res.status(403).json({ success: false, message: denied });
    // admin/team may keep a manager someone else set, so look up the current one
    const existing =
      data.managedBy && req.admin?.role !== "super" && mongoose.isValidObjectId(req.params.id)
        ? await Client.findOne({ _id: req.params.id, ...(await clientEditScope(req)) }, "managedBy")
        : null;
    const invalid = validateClient(data, false) || (await validateManager(data.managedBy, req, existing?.managedBy));
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, ...(await clientEditScope(req)) },
      data,
      { returnDocument: "after", runValidators: true },
    ).populate("managedBy", MANAGER_FIELDS);
    if (!client) {
      return res
        .status(404)
        .json({ success: false, message: "Client not found" });
    }
    // Turning "personal" on or off moves this client's payments out of or into the company wallet
    if (data.personal !== undefined) await syncClientPayments(client._id);
    return res.json({ success: true, client });
  } catch (error) {
    return fail(res, "Failed to update client", error);
  }
};

const deleteClient = async (req, res) => {
  try {
    const invoices = await Invoice.countDocuments({ client: req.params.id });
    if (invoices > 0) {
      return res.status(409).json({
        success: false,
        message: "Client has invoices. Delete them first.",
      });
    }
    const client = await Client.findOneAndDelete({ _id: req.params.id, ...(await clientEditScope(req)) });
    if (!client) {
      return res
        .status(404)
        .json({ success: false, message: "Client not found" });
    }
    await ClientDocument.deleteMany({ client: client._id });
    return res.json({ success: true, message: "Client deleted" });
  } catch (error) {
    return fail(res, "Failed to delete client", error);
  }
};

// GET /clients/:id — one client with its details and document list
const getClient = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }
    const client = await Client.findOne({ _id: req.params.id, ...(await clientScope(req)) }).populate(
      "managedBy",
      MANAGER_FIELDS,
    );
    if (!client) return res.status(404).json({ success: false, message: "Client not found" });
    return res.json({ success: true, client });
  } catch (error) {
    return fail(res, "Failed to load client", error);
  }
};

// Documents: anyone who can see the client may view them; adding or removing one
// needs edit access (the same people today, kept apart in case that changes)
const findClient = async (req, res, forChange) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ success: false, message: "Client not found" });
    return null;
  }
  const scope = forChange ? await clientEditScope(req) : await clientScope(req);
  const client = await Client.findOne({ _id: req.params.id, ...scope });
  if (!client) res.status(404).json({ success: false, message: "Client not found" });
  return client;
};

// What each document slot takes. Agreement, proposal and logo hold one file each
// (remove the old one to replace it); "other" holds any number.
const PDF = ["application/pdf"];
const PICTURES = ["image/png", "image/jpeg", "image/webp"];
const DOC_RULES = {
  agreement: { label: "Signed agreement", types: PDF, single: true, typeText: "a PDF" },
  proposal: { label: "Final proposal", types: PDF, single: true, typeText: "a PDF" },
  image: { label: "Logo / image", types: PICTURES, single: true, typeText: "a PNG, JPEG or WebP image" },
  other: { label: "Other files", types: [...PDF, ...PICTURES], single: false, typeText: "a PDF or image" },
};
const DOC_KINDS = Object.keys(DOC_RULES);
const cleanFilename = (name) =>
  String(name || "document")
    .replace(/[^\w.\- ]+/g, "_")
    .slice(0, 120) || "document";

// POST /clients/:id/documents (multipart: file, kind)
const uploadDocument = async (req, res) => {
  try {
    const client = await findClient(req, res, true);
    if (!client) return;
    const kind = DOC_KINDS.includes(req.body?.kind) ? req.body.kind : "other";
    const rule = DOC_RULES[kind];
    if (!rule.types.includes(req.file.mimetype)) {
      return res.status(400).json({ success: false, message: `${rule.label} must be ${rule.typeText}` });
    }
    if (rule.single && client.documents.some((d) => d.kind === kind)) {
      return res
        .status(400)
        .json({ success: false, message: `Remove the current ${rule.label.toLowerCase()} first, then upload the new one` });
    }
    const doc = await ClientDocument.create({ client: client._id, data: req.file.buffer, mimetype: req.file.mimetype });
    client.documents.push({
      _id: doc._id,
      kind,
      filename: cleanFilename(req.file.originalname),
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
      uploadedBy: req.admin.id,
    });
    await client.save();
    return res.status(201).json({ success: true, document: client.documents.at(-1), documents: client.documents });
  } catch (error) {
    return fail(res, "Failed to upload the file", error);
  }
};

// GET /clients/:id/documents/:docId — sends the file to a signed-in user who can see the client
const getDocument = async (req, res) => {
  try {
    const client = await findClient(req, res, false);
    if (!client) return;
    const meta = mongoose.isValidObjectId(req.params.docId) && client.documents.id(req.params.docId);
    const file = meta && (await ClientDocument.findOne({ _id: meta._id, client: client._id }));
    if (!file) return res.status(404).json({ success: false, message: "File not found" });
    res.set({
      "Content-Type": file.mimetype,
      "Content-Length": file.data.length,
      "Content-Disposition": `inline; filename="${cleanFilename(meta.filename)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    return res.send(file.data);
  } catch (error) {
    return fail(res, "Failed to load the file", error);
  }
};

// DELETE /clients/:id/documents/:docId
const deleteDocument = async (req, res) => {
  try {
    const client = await findClient(req, res, true);
    if (!client) return;
    const meta = mongoose.isValidObjectId(req.params.docId) && client.documents.id(req.params.docId);
    if (!meta) return res.status(404).json({ success: false, message: "File not found" });
    await ClientDocument.deleteOne({ _id: meta._id, client: client._id });
    meta.deleteOne();
    await client.save();
    return res.json({ success: true, documents: client.documents });
  } catch (error) {
    return fail(res, "Failed to remove the file", error);
  }
};

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Statement of account: every invoice is a debit, every payment a credit.
const getClientLedger = async (req, res) => {
  try {
    const client = await Client.findOne({ _id: req.params.id, ...(await clientScope(req)) }).populate(
      "managedBy",
      MANAGER_FIELDS,
    );
    if (!client) {
      return res
        .status(404)
        .json({ success: false, message: "Client not found" });
    }

    const invoices = await Invoice.find({
      ...(await invoiceScope(req)),
      client: client._id,
      status: { $nin: ["draft", "cancelled"] },
    }).sort({ issueDate: 1, createdAt: 1 });
    const invoiceIds = invoices.map((i) => i._id);
    const numberById = new Map(invoices.map((i) => [String(i._id), i.number]));
    const payments = await Payment.find({ invoice: { $in: invoiceIds } }).sort({
      paidAt: 1,
      createdAt: 1,
    });

    const rows = [
      ...invoices.map((inv) => ({
        date: inv.issueDate,
        type: "invoice",
        ref: inv.number,
        invoiceId: inv._id,
        description: `Invoice ${inv.number}`,
        dueDate: inv.dueDate,
        debit: inv.total,
        credit: 0,
        order: 0,
      })),
      ...payments.map((p) => ({
        date: p.paidAt,
        type: "payment",
        ref: numberById.get(String(p.invoice)) || "",
        invoiceId: p.invoice,
        paymentId: p._id,
        description: `Payment against ${numberById.get(String(p.invoice)) || "invoice"}`,
        method: p.method,
        reference: p.reference,
        debit: 0,
        credit: p.amount,
        order: 1,
      })),
    ].sort((a, b) => new Date(a.date) - new Date(b.date) || a.order - b.order);

    let balance = 0;
    const entries = rows.map(({ order: _order, ...row }) => {
      balance = round2(balance + row.debit - row.credit);
      return { ...row, balance };
    });

    const invoiced = round2(invoices.reduce((s, i) => s + i.total, 0));
    const paid = round2(payments.reduce((s, p) => s + p.amount, 0));
    const open = invoices
      .filter((i) => i.total > i.amountPaid)
      .sort((a, b) => a.dueDate - b.dueDate);
    const next = open[0];
    const now = new Date();

    return res.json({
      success: true,
      client,
      totals: {
        invoiced,
        paid,
        balance: round2(invoiced - paid),
        overdueAmount: round2(
          open
            .filter((i) => i.dueDate < now)
            .reduce((s, i) => s + (i.total - i.amountPaid), 0),
        ),
        invoiceCount: invoices.length,
      },
      nextDue: next
        ? {
            invoiceId: next._id,
            number: next.number,
            dueDate: next.dueDate,
            amount: round2(next.total - next.amountPaid),
            overdue: next.dueDate < now,
          }
        : null,
      // Unpaid invoices, soonest due first
      openInvoices: open.map((i) => ({
        _id: i._id,
        number: i.number,
        dueDate: i.dueDate,
        total: i.total,
        balance: round2(i.total - i.amountPaid),
        overdue: i.dueDate < now,
      })),
      entries,
    });
  } catch (error) {
    return fail(res, "Failed to load the client ledger", error);
  }
};

module.exports = {
  getClient,
  uploadDocument,
  getDocument,
  deleteDocument,
  getClients,
  createClient,
  updateClient,
  deleteClient,
  getClientLedger,
};

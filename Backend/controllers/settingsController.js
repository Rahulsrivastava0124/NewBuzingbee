const Settings = require("../models/Settings");
const { encrypt, decrypt } = require("../utils/secretBox");
const { errorDetail } = require("../utils/errors");
const { uploadLogoAndGetUrl, uploadSharedFile } = require("../services/storageService");
const Admin = require("../models/Admin");
const { dayMonthYear } = require("../utils/invoiceText");
const { sniffImageType } = require("../utils/imageSniff");
const { PAYMENT_FIELDS, UPI_RE } = require("../utils/payment");
const {
  WHATSAPP_MESSAGES,
  WHATSAPP_KEYS,
  applyWhatsAppOverrides,
  defaultWid,
  templateWid,
  widFor,
  normalizeIndianMobile,
  sendWhatsAppTemplate,
  sendWhatsAppDocument,
} = require("../utils/whatsappOtp");
const {
  applySmtpOverrides,
  checkSmtpConnection,
  logSmtpStatus,
  sendMail,
  getConfig,
} = require("../services/mailService");

const COMPANY_FIELDS = [
  "name",
  "legalName",
  "email",
  "phone",
  "website",
  "address",
  "city",
  "state",
  "postalCode",
  "country",
  "gstin",
  "pan",
  "logoUrl",
  "invoiceFooter",
  ...PAYMENT_FIELDS,
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// "Name <user@host>" or a bare address
const FROM_RE = /^(?:[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/;

const fail = (res, status, message, error) =>
  res.status(status).json({ success: false, message, ...(error ? { error: errorDetail(error) } : {}) });

const getDoc = async () => {
  let doc = await Settings.findOne({ key: "main" }).select("+smtp.passEncrypted");
  if (!doc) doc = await Settings.create({ key: "main" });
  return doc;
};

// Push the stored SMTP values into the mail service (called on boot and on save)
const loadSmtpIntoMailer = async () => {
  const doc = await getDoc();
  applySmtpOverrides({
    host: doc.smtp.host,
    port: doc.smtp.port,
    secure: doc.smtp.secure,
    user: doc.smtp.user,
    pass: decrypt(doc.smtp.passEncrypted),
    from: doc.smtp.from,
  });
  return doc;
};

const publicSmtp = (_doc) => {
  const effective = getConfig();
  return {
    host: effective.host,
    port: effective.port,
    secure: effective.secure,
    user: effective.user,
    from: effective.from,
    // The password is never sent back, only whether one is configured
    passSet: Boolean(effective.pass),
    configured: effective.missing.length === 0,
    missing: effective.missing,
  };
};

const publicCompany = (doc) => {
  const out = {};
  COMPANY_FIELDS.forEach((field) => {
    out[field] = doc.company?.[field] ?? "";
  });
  return out;
};

// Company details are readable by any signed-in user (invoices print them);
// SMTP details only by the super admin
const getSettings = async (req, res) => {
  try {
    const doc = await getDoc();
    return res.json({
      success: true,
      company: publicCompany(doc),
      ...(req.admin?.role === "super" && { smtp: publicSmtp(doc) }),
    });
  } catch (error) {
    return fail(res, 500, "Failed to load settings", error);
  }
};

// Public: only what the sign-in screens need to show the brand
const getBrand = async (_req, res) => {
  try {
    const doc = await getDoc();
    return res.json({
      success: true,
      name: doc.company?.name || "",
      logoUrl: doc.company?.logoUrl || "",
    });
  } catch (error) {
    return fail(res, 500, "Failed to load brand", error);
  }
};

// Public: the logo's bytes from this API's own address. The file lives in R2, which
// doesn't let other sites read it, so the panel can't draw it into a PDF directly.
// Kept in memory per logo address, so this public route never re-downloads it from R2
let logoCache = { url: "", type: "", bytes: null };
const getBrandLogo = async (_req, res) => {
  try {
    const url = (await getDoc()).company?.logoUrl || "";
    let type;
    let bytes;
    if (url && logoCache.url === url) ({ type, bytes } = logoCache);
    else {
      const inline = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(url);
      if (inline) {
        [, type] = inline;
        bytes = Buffer.from(inline[2], "base64");
      } else if (/^https:\/\//.test(url)) {
        const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
        type = response.headers.get("content-type") || "";
        if (!response.ok || !/^image\/(png|jpeg|webp)$/.test(type)) {
          return fail(res, 502, "Couldn't load the logo", new Error(`R2 replied ${response.status} ${type}`));
        }
        bytes = Buffer.from(await response.arrayBuffer());
      } else {
        return res.status(404).json({ success: false, message: "No logo uploaded" });
      }
      logoCache = { url, type, bytes };
    }
    res.set({ "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" });
    return res.send(bytes);
  } catch (error) {
    return fail(res, 500, "Failed to load logo", error);
  }
};

const updateCompany = async (req, res) => {
  try {
    const body = req.body || {};
    const doc = await getDoc();

    if (body.email && !EMAIL_RE.test(String(body.email).trim())) {
      return fail(res, 400, "Company email is not valid");
    }
    if (body.upiId && !UPI_RE.test(String(body.upiId).trim())) {
      return fail(res, 400, "UPI ID must look like name@bank");
    }
    if (!String(body.name ?? doc.company.name ?? "").trim()) {
      return fail(res, 400, "Company name is required");
    }

    COMPANY_FIELDS.forEach((field) => {
      if (body[field] !== undefined) {
        doc.company[field] = String(body[field]);
      }
    });
    await doc.save();

    return res.json({ success: true, company: publicCompany(doc) });
  } catch (error) {
    return fail(res, 500, "Failed to save company details", error);
  }
};

const updateSmtp = async (req, res) => {
  try {
    const { host, port, secure, user, pass, from, clearPassword } = req.body || {};
    const doc = await getDoc();

    if (host !== undefined) {
      const value = String(host).trim();
      if (value && !/^[A-Za-z0-9.-]+$/.test(value)) {
        return fail(res, 400, "SMTP host is not valid");
      }
      doc.smtp.host = value;
    }
    if (port !== undefined && port !== "") {
      const value = Number(port);
      if (!Number.isInteger(value) || value < 1 || value > 65535) {
        return fail(res, 400, "SMTP port must be between 1 and 65535");
      }
      doc.smtp.port = value;
    }
    if (secure !== undefined) doc.smtp.secure = Boolean(secure);
    if (user !== undefined) {
      const value = String(user).trim();
      if (value && !EMAIL_RE.test(value)) {
        return fail(res, 400, "SMTP username must be the full email address");
      }
      doc.smtp.user = value;
    }
    if (from !== undefined) {
      const value = String(from).trim();
      if (value && !FROM_RE.test(value)) {
        return fail(res, 400, 'Sender must look like "Name <email@domain.com>"');
      }
      doc.smtp.from = value;
    }
    // Blank password = keep the current one
    if (typeof pass === "string" && pass !== "") {
      doc.smtp.passEncrypted = encrypt(pass);
    } else if (clearPassword) {
      doc.smtp.passEncrypted = "";
    }
    await doc.save();

    const fresh = await loadSmtpIntoMailer();
    const status = await checkSmtpConnection();
    logSmtpStatus(status);

    return res.json({
      success: true,
      smtp: publicSmtp(fresh),
      connection: {
        connected: status.connected,
        code: status.code,
        responseCode: status.responseCode,
        message: status.message,
        hints: status.hints,
        latencyMs: status.latencyMs,
        missing: status.missing,
      },
    });
  } catch (error) {
    return fail(res, 500, "Failed to save email settings", error);
  }
};

const testSmtp = async (req, res) => {
  const to = String(req.body?.to || "").trim();
  if (!EMAIL_RE.test(to)) {
    return fail(res, 400, "A valid recipient email is required");
  }
  try {
    await sendMail({
      to,
      subject: "BuzingBee SMTP test",
      text: `This is a test email from the BuzingBee admin panel, sent ${new Date().toISOString()}.`,
    });
    return res.json({ success: true, message: `Test email sent to ${to}` });
  } catch (error) {
    return fail(res, 502, "Failed to send the test email", error);
  }
};

const uploadLogo = async (req, res) => {
  try {
    if (!req.file) return fail(res, 400, "Choose an image to upload");
    const detected = sniffImageType(req.file.buffer);
    if (!detected) return fail(res, 400, "The uploaded file is not a valid image");
    req.file.mimetype = detected;
    const url = await uploadLogoAndGetUrl(req.file);
    if (!url) return fail(res, 400, "The uploaded file was empty");

    const doc = await getDoc();
    doc.company.logoUrl = url;
    await doc.save();
    return res.json({ success: true, logoUrl: url });
  } catch (error) {
    return fail(res, error.status || 500, error.message || "Failed to upload the logo");
  }
};

const removeLogo = async (_req, res) => {
  try {
    const doc = await getDoc();
    doc.company.logoUrl = "";
    await doc.save();
    return res.json({ success: true, logoUrl: "" });
  } catch (error) {
    return fail(res, 500, "Failed to remove the logo", error);
  }
};

// ---- WhatsApp messages: on/off, template WID and its sender number per message ----

const savedWhatsApp = (doc) =>
  Object.fromEntries(
    WHATSAPP_KEYS.map((key) => {
      const saved = doc.whatsapp?.[key] || {};
      return [key, { enabled: saved.enabled ?? null, wid: saved.wid || "", sender: saved.sender || "" }];
    }),
  );

// Push the saved switches and WIDs into the sender (called on boot and on save)
const loadWhatsAppSettings = async () => {
  const doc = await getDoc();
  applyWhatsAppOverrides(savedWhatsApp(doc));
};

const whatsappView = (doc) => {
  const saved = savedWhatsApp(doc);
  return {
    apiKeySet: Boolean(process.env.AUTHKEY_API_KEY),
    messages: WHATSAPP_KEYS.map((key) => {
      const { label, description, variables } = WHATSAPP_MESSAGES[key];
      return {
        key,
        label,
        description,
        variables,
        enabled: saved[key].enabled !== false,
        wid: saved[key].wid,
        sender: saved[key].sender,
        defaultWid: defaultWid(key),
        // what actually goes out now ("" = nothing is sent)
        activeWid: widFor(key),
      };
    }),
  };
};

const getWhatsApp = async (_req, res) => {
  try {
    return res.json({ success: true, ...whatsappView(await getDoc()) });
  } catch (error) {
    return fail(res, 500, "Failed to load WhatsApp settings", error);
  }
};

// PUT /settings/whatsapp { [key]: { enabled?: boolean, wid?: "57645" | "", sender?: "918585891883" | "" } }
const updateWhatsApp = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const doc = await getDoc();
    for (const [key, change] of Object.entries(body)) {
      if (!WHATSAPP_KEYS.includes(key) || !change || typeof change !== "object") {
        return fail(res, 400, "Unknown WhatsApp message");
      }
      if (change.enabled !== undefined) {
        if (typeof change.enabled !== "boolean") return fail(res, 400, "On/off must be true or false");
        doc.set(`whatsapp.${key}.enabled`, change.enabled);
      }
      if (change.wid !== undefined) {
        const wid = String(change.wid ?? "").trim();
        if (wid && !/^\d{1,12}$/.test(wid)) return fail(res, 400, "The WID is the template's number, like 57645");
        doc.set(`whatsapp.${key}.wid`, wid);
      }
      if (change.sender !== undefined) {
        // digits with the country code; a plain Indian mobile gets its 91
        const typed = String(change.sender ?? "").trim();
        const sender = normalizeIndianMobile(typed) ? `91${normalizeIndianMobile(typed)}` : typed.replace(/\D/g, "");
        if (typed && (!/^\+?[\d\s-]+$/.test(typed) || !/^\d{10,15}$/.test(sender))) {
          return fail(res, 400, "Enter the WhatsApp number with its country code, like 918585891883");
        }
        doc.set(`whatsapp.${key}.sender`, sender);
      }
    }
    await doc.save();
    applyWhatsAppOverrides(savedWhatsApp(doc));
    return res.json({ success: true, ...whatsappView(doc) });
  } catch (error) {
    return fail(res, 500, "Failed to save WhatsApp settings", error);
  }
};

// A one-page PDF saying "Test invoice", for test sends of the invoice and receipt templates
const samplePdf = () => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  ];
  const text = "BT /F1 24 Tf 72 760 Td (Test invoice - BuzingBee WhatsApp test) Tj ET";
  objects.push(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
};
// uploaded once per server start, so repeated tests don't fill storage
let samplePdfUrl = null;

// POST /settings/whatsapp/test { key, phone?, wid? }: sends the message with sample values
// to the given number (default: the super admin's own). Uses the WID typed in the box if
// given, else the saved one; works while the message is switched off, so it can be tried first.
const testWhatsApp = async (req, res) => {
  try {
    const { key } = req.body || {};
    const message = WHATSAPP_MESSAGES[key];
    if (!message || !WHATSAPP_KEYS.includes(key)) return fail(res, 400, "Unknown WhatsApp message");
    if (!process.env.AUTHKEY_API_KEY) return fail(res, 503, "No authkey.io API key on the server");

    const wid = String(req.body.wid ?? "").trim() || templateWid(key);
    if (!/^\d{1,12}$/.test(wid)) return fail(res, 400, "Set a WID for this message first");

    const me = await Admin.findById(req.admin.id).select("username phone").lean();
    const phone = normalizeIndianMobile(String(req.body.phone || me?.phone || ""));
    if (!phone) return fail(res, 400, "Enter a valid 10-digit mobile number");

    const values = message.sample(me?.username || "Test", dayMonthYear(Date.now() + 3 * 86400000));
    let reply;
    try {
      if (message.document) {
        if (!samplePdfUrl) {
          samplePdfUrl = await uploadSharedFile(samplePdf(), "invoices", "test_invoice.pdf", "application/pdf");
        }
        reply = await sendWhatsAppDocument(phone, wid, values, { name: "test_invoice.pdf", url: samplePdfUrl });
      } else {
        reply = await sendWhatsAppTemplate(phone, wid, values);
      }
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      return fail(res, 502, `WhatsApp didn't take it: ${error.providerMessage || "no reply"}`);
    }
    return res.json({ success: true, phone: `••••••${phone.slice(-4)}`, wid, logId: reply?.logId || "" });
  } catch (error) {
    return fail(res, 500, "Failed to send the test message", error);
  }
};

module.exports = {
  testWhatsApp,
  getWhatsApp,
  updateWhatsApp,
  loadWhatsAppSettings,
  uploadLogo,
  removeLogo,
  getSettings,
  getBrand,
  getBrandLogo,
  updateCompany,
  updateSmtp,
  testSmtp,
  loadSmtpIntoMailer,
};

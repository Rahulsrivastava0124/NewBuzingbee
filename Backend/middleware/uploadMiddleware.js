const multer = require("multer");
const { keepCompany } = require("../utils/tenant");
const { sniffImageType, sniffInvoiceType, sniffTemplateFile } = require("../utils/imageSniff");
const storage = multer.memoryStorage();

const rawBlogUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
      return;
    }
    cb(new Error("Only image files are allowed"));
  },
});

// The declared MIME type comes from the client and can be forged, so the file
// content itself must look like an image (PNG, JPEG, WebP or GIF).
const verifyImageContent = (req, res, next) => {
  if (!req.file) return next();
  const detected = sniffImageType(req.file.buffer);
  if (!detected) {
    return res.status(400).json({
      success: false,
      message: "The uploaded file is not a valid image",
    });
  }
  req.file.mimetype = detected;
  return next();
};

// Same API as multer: uploadBlogImage.single("image") -> [parse, verify]
const uploadBlogImage = {
  single: (field) => [
    // Turn multer's errors (wrong type, too large) into a clean 400
    (req, res, next) =>
      keepCompany(rawBlogUpload.single(field))(req, res, (error) => {
        if (!error) return next();
        return res.status(400).json({
          success: false,
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "Image must be 5 MB or smaller"
              : error.message,
        });
      }),
    verifyImageContent,
  ],
};

// Logos: raster formats only (SVG can carry scripts), 2 MB cap
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

const rawLogoUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (LOGO_TYPES.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error("Logo must be a PNG, JPEG or WebP image"));
  },
});

// [parse, verify] for the form field "logo"
const uploadLogo = [
  (req, res, next) =>
    keepCompany(rawLogoUpload.single("logo"))(req, res, (error) => {
      if (!error) return next();
      return res.status(400).json({
        success: false,
        message: error.code === "LIMIT_FILE_SIZE" ? "Logo must be 2 MB or smaller" : error.message,
      });
    }),
  verifyImageContent,
];

// Private documents: PDF or photo (PNG, JPEG, WebP), 8 MB cap. The content is
// checked too, since the declared type comes from the client.
const DOC_MAX_MB = 8;
const rawDocUpload = multer({
  storage,
  limits: { fileSize: DOC_MAX_MB * 1024 * 1024 },
});

// uploadDocument("file", "Agreement") -> [parse, verify]; `label` names the file in errors
const uploadDocument = (field, label = "File") => [
  (req, res, next) =>
    keepCompany(rawDocUpload.single(field))(req, res, (error) => {
      if (!error) return next();
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? `${label} must be ${DOC_MAX_MB} MB or smaller`
            : error.message,
      });
    }),
  (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ success: false, message: `Choose a ${label.toLowerCase()} to upload` });
    }
    const detected = sniffInvoiceType(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        success: false,
        message: `${label} must be a PDF, PNG, JPEG or WebP file`,
      });
    }
    req.file.mimetype = detected;
    return next();
  },
];

// Expense invoices
const uploadInvoice = (field) => uploadDocument(field, "Invoice");

// The photo, video or PDF on top of a WhatsApp template, or the one of each card, in `files`. What kind it must be and how
// big depends on the rest of the form: services/whatsappTemplates.js
const TEMPLATE_MAX_MB = 16;
const TEMPLATE_ALL_MB = 60; // they are held in memory
const rawTemplateUpload = multer({ storage, limits: { fileSize: TEMPLATE_MAX_MB * 1024 * 1024 } });
const uploadTemplateFiles = (req, res, next) => {
  if (Number(req.get("content-length")) > (TEMPLATE_ALL_MB + 1) * 1024 * 1024) {
    req.resume();
    return res.status(413).json({ success: false, message: `The files together must be ${TEMPLATE_ALL_MB} MB or smaller` });
  }
  return keepCompany(rawTemplateUpload.array("files", 10))(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE" ? `A file must be ${TEMPLATE_MAX_MB} MB or smaller` : error.message;
      return res.status(400).json({ success: false, message });
    }
    for (const file of req.files || []) file.mimetype = sniffTemplateFile(file.buffer) || "";
    return next();
  });
};

// The photo or PDF sent in a WhatsApp chat, in `file`. A request without one passes through
const rawChatUpload = multer({ storage, defParamCharset: "utf8", limits: { fileSize: 16 * 1024 * 1024 } });
const uploadChatFile = (req, res, next) =>
  keepCompany(rawChatUpload.single("file"))(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "The file must be 16 MB or smaller" : error.message });
    if (req.file) req.file.mimetype = sniffInvoiceType(req.file.buffer) || "";
    return next();
  });

module.exports = {
  uploadChatFile,
  uploadTemplateFiles,
  uploadDocument,
  uploadInvoice,
  verifyImageContent,
  uploadBlogImage,
  uploadLogo,
};

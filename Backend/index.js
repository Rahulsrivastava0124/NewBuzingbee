const path = require("path");
// Load .env before any module reads process.env at require time
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const express = require("express");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { isProduction, parseList, validateEnv } = require("./config");
const { auditTrail } = require("./middleware/auditLog");
const { connectionPromise } = require("./db.collection");
const adminRoutes = require("./routes/adminRoutes");
const blogRoutes = require("./routes/blogRoutes");
const caseStudyRoutes = require("./routes/caseStudyRoutes");
const enquiryRoutes = require("./routes/enquiryRoutes");
const healthRoutes = require("./routes/healthRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const financeRoutes = require("./routes/financeRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const leadRoutes = require("./routes/leadRoutes");
const mobileRoutes = require("./routes/mobileRoutes");
const crmRoutes = require("./routes/crmRoutes");
const formRoutes = require("./routes/formRoutes");
const hookRoutes = require("./routes/hookRoutes");
const companyRoutes = require("./routes/companyRoutes");
const appRoutes = require("./routes/appRoutes");
const { runFollowUpDigest } = require("./services/followUpDigest");
const { runOverdueReminders } = require("./services/overdueReminders");
const { runRecurringInvoices } = require("./services/recurringInvoices");
const { runCampaigns } = require("./services/whatsappCampaigns");
const { runFollowUps } = require("./services/whatsappSend");
const { checkPages } = require("./services/facebookLeads");
const { loadSmtpIntoMailer, loadWhatsAppSettings } = require("./controllers/settingsController");
const { autoPublishScheduledBlogs } = require("./controllers/blogController");
const { checkR2Connection } = require("./services/storageService");
const { HOME_ID, inCompany } = require("./utils/tenant");
const { allowMoreNumbers } = require("./utils/setUpHome");
const {
  checkSmtpConnection,
  logSmtpStatus,
} = require("./services/mailService");

// Refuse to start with an unsafe production configuration
const envCheck = validateEnv();
envCheck.warnings.forEach((message) => console.warn(`[config] ${message}`));
if (envCheck.errors.length) {
  envCheck.errors.forEach((message) => console.error(`[config] ${message}`));
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;
const BODY_SIZE_LIMIT = process.env.BODY_SIZE_LIMIT || "5mb";
const allowedOrigins = parseList(process.env.CORS_ORIGINS);

// Behind nginx / a load balancer, trust the first proxy so req.ip and the
// rate limiters see the real client address. Production runs behind a proxy,
// so it trusts one hop unless TRUST_PROXY says otherwise ("0"/"false" turns it off).
const trustProxy = process.env.TRUST_PROXY ?? (isProduction ? "1" : "");
if (trustProxy && !["0", "false"].includes(trustProxy.toLowerCase())) {
  const value = Number(trustProxy);
  app.set("trust proxy", Number.isNaN(value) ? trustProxy : value);
}

// Middleware
app.disable("x-powered-by");
app.use(compression()); // lists are mostly text: about a fifth of the size
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin: (origin, callback) => {
            // Non-browser clients (curl, server-to-server) send no Origin
            if (!origin || allowedOrigins.includes(origin)) {
              return callback(null, true);
            }
            return callback(null, false);
          },
        }
      : undefined,
  ),
);
app.use(
  express.json({
    limit: BODY_SIZE_LIMIT,
    // a webhook is signed over its exact bytes
    verify: (req, _res, bytes) => {
      if (req.originalUrl.startsWith("/api/hooks/")) req.rawBody = bytes;
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: BODY_SIZE_LIMIT }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Before the ceiling below: Meta sends every client's WhatsApp news from a few addresses
app.use("/api/hooks", hookRoutes);

// Broad per-IP ceiling for the whole API. It is far above normal use (the public
// site renders server-side from a single IP) and only stops floods.
app.use(
  "/api",
  rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Slow down." },
  }),
);

// Record what signed-in admins change (who, what, when, from where)
app.use(auditTrail);

// Routes
app.use("/api/admin", adminRoutes);
app.use("/api/blog", blogRoutes);
app.use("/api/case-studies", caseStudyRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/mobile", mobileRoutes);
app.use("/api/crm", crmRoutes); // a company's own team, roles and plan
app.use("/api/companies", companyRoutes); // the companies using the CRM
app.use("/api", formRoutes); // website forms and lead APIs of clients: public
// /app is the short link people share; the panel and the app call it under /api
app.use(["/app", "/api/app"], appRoutes);
app.use("/health", healthRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

// Error handler: payload limits get a helpful message, everything else is
// logged server-side and returned without internal details in production.
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.too.large" || err?.status === 413) {
    return res.status(413).json({
      success: false,
      message:
        "Payload Too Large. Reduce content/image size or increase BODY_SIZE_LIMIT.",
    });
  }

  const status = err?.status >= 400 && err?.status < 600 ? err.status : 500;
  if (status >= 500) console.error("[error]", err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error" : err.message,
  });
});

const assignUnownedInvoices = async () => {
  const Admin = require("./models/Admin");
  const Invoice = require("./models/Invoice");
  const superAdmin = await Admin.findOne({ email: Admin.SUPER_EMAIL }, "_id");
  if (!superAdmin) return;
  const { modifiedCount } = await Invoice.updateMany(
    { billedBy: { $exists: false } },
    { $set: { billedBy: superAdmin._id } },
  );
  if (modifiedCount) console.log(`[invoices] Assigned ${modifiedCount} unowned invoice(s) to the super admin`);
};

let schedulerTimer = null;

const server = app.listen(PORT, () => {
  console.log(
    `Server is running on port ${PORT} (${isProduction ? "production" : "development"})`,
  );

  checkR2Connection()
    .then((status) => {
      if (status.connected) {
        console.log("[R2] Connected", {
          bucket: status.bucket,
          apiEndpoint: status.apiEndpoint,
          publicBaseUrl: status.publicBaseUrl,
        });
        return;
      }

      console.warn("[R2] Not ready", {
        bucket: status.bucket,
        apiEndpoint: status.apiEndpoint,
        publicBaseUrl: status.publicBaseUrl,
        missing: status.missing,
        code: status.code,
        message: status.message,
      });
    })
    .catch((error) => {
      console.error("[R2] Startup check failed", error.message);
    });
});

// Express 5 passes listen errors to the callback as if they were success;
// handle them explicitly so a taken port cannot look like a healthy start.
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${PORT} is already in use`
      : `Server error: ${error.message}`,
  );
  process.exit(1);
});

// Start the scheduled blog publisher only after MongoDB is connected
connectionPromise
  .then(async () => {
    // SMTP settings saved in the admin panel override the environment
    try {
      await loadSmtpIntoMailer();
    } catch (error) {
      console.error("[SMTP] Could not load saved settings:", error.message);
    }
    // WhatsApp on/off switches and template WIDs saved in the admin panel
    try {
      await loadWhatsAppSettings();
    } catch (error) {
      console.error("[WhatsApp] Could not load saved settings:", error.message);
    }
    checkSmtpConnection()
      .then(logSmtpStatus)
      .catch((error) => {
        console.error("[SMTP] Startup check failed", error.message);
      });

    autoPublishScheduledBlogs().catch((error) => {
      console.error("Error auto-publishing scheduled blogs on startup:", error);
    });

    // A client can have more than one WhatsApp number now. Live only: a computer at work can be on the live database too
    if (isProduction) allowMoreNumbers().catch((error) => console.error("[whatsapp] old indexes are still there:", error.message));

    // Bills created before invoices had an owner belong to the super admin
    inCompany(HOME_ID, assignUnownedInvoices).catch((error) => {
      console.error("[invoices] Could not assign unowned invoices:", error.message);
    });

    schedulerTimer = setInterval(() => {
      autoPublishScheduledBlogs().catch((error) => {
        console.error("Error auto-publishing scheduled blogs:", error);
      });
      // Morning "follow-ups due today" push (no-op until Firebase is configured)
      runFollowUpDigest().catch((error) => {
        console.error("[push] follow-up digest failed:", error.message);
      });
      // 10:30 am WhatsApp payment reminders for company-client invoices (off until a template WID is set: Settings > WhatsApp or AUTHKEY_OVERDUE_WID)
      runOverdueReminders().catch((error) => {
        console.error("[overdue] reminder run failed:", error.message);
      });
      // Next period's invoice for monthly / yearly line items
      runRecurringInvoices().catch((error) => {
        console.error("[recurring] run failed:", error.message);
      });
      // The clients' WhatsApp campaigns that are due (9 am to 8 pm)
      runCampaigns().catch((error) => {
        console.error("[campaigns] run failed:", error.message);
      });
      // WhatsApp to leads whose follow-up is due, for clients who turned it on
      runFollowUps().catch((error) => {
        console.error("[whatsapp] follow-up run failed:", error.message);
      });
      // The clients' Facebook Pages, each once a day: still connected, and no lead missed
      checkPages().catch((error) => {
        console.error("[facebook] check failed:", error.message);
      });
    }, 60000);
  })
  .catch((error) => {
    console.error("MongoDB unavailable:", error.message);
    if (isProduction) process.exit(1);
    console.error("Scheduler not started due to DB connection failure");
  });

// Graceful shutdown for process managers / containers
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  if (schedulerTimer) clearInterval(schedulerTimer);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});

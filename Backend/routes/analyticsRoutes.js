const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  trackAnalyticsEvent,
  getAnalyticsSummary,
  getAnalyticsOverview,
  getHourlyAnalytics,
  getDetailedAnalytics,
} = require("../controllers/analyticsController");
const { getHome, saveWidgets } = require("../controllers/homeController");
const { protectAdmin, requireAccess } = require("../middleware/authMiddleware");

const analyticsReader = [protectAdmin, requireAccess("traffic.read")];

const router = express.Router();

// Public tracking endpoint for website/app events. Real visitors send one event
// per page view; this stops scripted floods.
const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many tracking events" },
});

router.post("/track", trackLimiter, trackAnalyticsEvent);

// The dashboard: everyone's first page, each with what they may see (homeController)
router.get("/home", protectAdmin, getHome);
router.put("/home/widgets", protectAdmin, saveWidgets);

// Admin dashboard analytics
router.get("/summary", analyticsReader, getAnalyticsSummary);
router.get("/overview", analyticsReader, getAnalyticsOverview);
router.get("/hourly", analyticsReader, getHourlyAnalytics);
router.get("/detailed", analyticsReader, getDetailedAnalytics);

module.exports = router;

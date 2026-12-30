const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  submitEnquiry,
  getAllEnquiries,
  getEnquiryById,
  updateEnquiry,
  deleteEnquiry,
  getEnquiryStats,
} = require("../controllers/enquiryController");
const { sendOtp, verifyOtp } = require("../controllers/otpController");
const { protectAdmin, requireAccess } = require("../middleware/authMiddleware");

const may = (action) => [protectAdmin, requireAccess(`enquiries.${action}`)];

const router = express.Router();

// Rate-limit public submission to prevent spam
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 5,
  message: {
    success: false,
    message: "Too many submissions. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Phone verification (WhatsApp OTP): caps per IP on top of the per-number cooldown
const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: "Too many code requests. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: "Too many attempts. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public
router.post("/otp/send", otpSendLimiter, sendOtp);
router.post("/otp/verify", otpVerifyLimiter, verifyOtp);
router.post("/submit", submitLimiter, submitEnquiry);

// Admin-protected
router.get("/stats", may("read"), getEnquiryStats);
router.get("/", may("read"), getAllEnquiries);
router.get("/:id", may("read"), getEnquiryById);
router.put("/:id", may("update"), updateEnquiry);
router.delete("/:id", may("delete"), deleteEnquiry);

module.exports = router;

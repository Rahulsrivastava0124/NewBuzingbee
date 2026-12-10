const express = require("express");
const { protectAdmin, requireSuper } = require("../middleware/authMiddleware");
const { uploadLogo: uploadLogoFile } = require("../middleware/uploadMiddleware");
const {
  uploadLogo,
  removeLogo,
  getSettings,
  getBrand,
  getBrandLogo,
  updateCompany,
  updateSmtp,
  testSmtp,
  getWhatsApp,
  updateWhatsApp,
  testWhatsApp,
} = require("../controllers/settingsController");

const router = express.Router();

router.get("/brand", getBrand);
router.get("/brand/logo", getBrandLogo);

router.use(protectAdmin);

router.get("/", getSettings);

// Changing company details or SMTP is super-admin only
router.use(requireSuper);

router.put("/company", updateCompany);
router.post("/company/logo", (req, res, next) => {
  // Surface multer errors (size, type) as JSON instead of the default 500
  uploadLogoFile.single("logo")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Logo must be 2 MB or smaller"
            : error.message,
      });
    }
    return next();
  });
}, uploadLogo);
router.delete("/company/logo", removeLogo);
router.put("/smtp", updateSmtp);
router.post("/smtp/test", testSmtp);
router.get("/whatsapp", getWhatsApp);
router.put("/whatsapp", updateWhatsApp);
router.post("/whatsapp/test", testWhatsApp);

module.exports = router;

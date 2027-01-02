const express = require("express");
const { protectAdmin, requireSuper } = require("../middleware/authMiddleware");
const { uploadLogo } = require("../middleware/uploadMiddleware");
const c = require("../controllers/companyController");

const router = express.Router();

// BuzingBee's super admin only
router.use(protectAdmin, requireSuper);

router.get("/", c.listCompanies);
router.post("/", c.onboard);
router.post("/quote", c.getQuote);
router.get("/use", c.getUse);
router.get("/:id", c.getCompany);
router.patch("/:id", c.updateCompany);
router.post("/:id/logo", uploadLogo, c.setLogo);
router.delete("/:id/logo", c.setLogo);
router.post("/:id/examples", c.fillExamples);
router.post("/:id/purchase", c.purchase);
router.post("/:id/trial", c.extendTrial);
router.post("/:id/bills/:billId/paid", c.markPaid);

module.exports = router;

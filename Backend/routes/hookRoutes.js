const express = require("express");
const { verifyHook, takeHook } = require("../controllers/crmWhatsappController");
const facebook = require("../controllers/crmFacebookController");

// Called by other companies' servers, not by a signed-in person: each checks who is calling itself
const router = express.Router();

router.get("/whatsapp", verifyHook);
router.post("/whatsapp", takeHook);
// the same app and the same word, for its Pages
router.get("/facebook", verifyHook);
router.post("/facebook", facebook.takeHook);

module.exports = router;

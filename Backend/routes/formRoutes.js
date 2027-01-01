const express = require("express");
const rateLimit = require("express-rate-limit");
const { showForm, takeForm, takeApi } = require("../controllers/crmFormController");

// The public side of website forms and lead APIs (no sign-in; the key in the address says whose)
const router = express.Router();
const limit = (windowMs, max) => rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message: "Too many entries. Please try again later." } });

router.get("/forms/:key", showForm);
router.post("/forms/:key", limit(15 * 60 * 1000, 10), takeForm);
router.post("/inbound/:key", limit(60 * 1000, 60), takeApi);

module.exports = router;

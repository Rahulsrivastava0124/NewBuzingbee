const express = require("express");
const { protectAdmin, requireCrm } = require("../middleware/authMiddleware");
const m = require("../controllers/mobileController");

const router = express.Router();

// Every mobile endpoint needs a signed-in admin with CRM access, same rule as
// the web CRM. Team members are further scoped to their own data in the controller.
router.use(protectAdmin, requireCrm);

// Device
router.post("/devices/register", m.registerDevice);
router.post("/devices/consent", m.setConsent);

// Leads (cursor-paged)
router.get("/leads", m.getLeads);
router.post("/leads", m.createLead);
router.get("/leads/:id", m.getLead);
router.post("/leads/:id/outcome", m.logOutcome);
router.post("/leads/from-call", m.convertCallToLead);

// Calls
router.post("/call-logs", m.syncCallLogs);
router.get("/calls", m.getCalls);

// Recordings (presigned direct-to-R2)
router.post("/recordings/presign", m.presignRecording);
router.post("/recordings/confirm", m.confirmRecording);
router.get("/recordings/:id/url", m.getRecordingUrl);

module.exports = router;

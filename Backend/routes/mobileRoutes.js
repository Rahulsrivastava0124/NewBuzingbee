const express = require("express");
const { protectAdmin, requireCrm } = require("../middleware/authMiddleware");
const m = require("../controllers/mobileController");
const t = require("../controllers/telecallerController");
const me = require("../controllers/meController");

const router = express.Router();

// Every mobile endpoint needs a signed-in admin with CRM access, same rule as
// the web CRM. Team members are further scoped to their own data in the controller.
router.use(protectAdmin, requireCrm);

// Device
router.post("/devices/register", m.registerDevice);
router.post("/devices/consent", m.setConsent);
router.post("/devices/heartbeat", m.deviceHeartbeat);

// The signed-in user's own stats and HR profile (leaves, salary slips)
router.get("/me/stats", me.myStats);
router.get("/me/profile", me.myProfile);
router.post("/me/leaves", me.applyLeave);
router.delete("/me/leaves/:id", me.cancelLeave);

// Call tasks: the agent's own list + ack
router.get("/tasks", m.getMyTasks);
router.post("/tasks/:id/ack", m.ackTask);
// Web "Call" button: ring a lead from my own phone
router.post("/dial", m.dialOnPhone);

// Manager-only call tasks and device admin (the handlers check the role)
router.get("/admin/tasks", m.listLeadTasks);
router.post("/admin/tasks", m.createTask);
router.post("/admin/tasks/:id/cancel", m.cancelTask);
router.get("/admin/devices", m.listDevices);
router.post("/admin/devices/:id/revoke", m.revokeDevice);
router.post("/admin/devices/:id/restore", m.restoreDevice);
router.get("/admin/telecallers", t.listTelecallers);
router.post("/admin/telecallers", t.createTelecaller);
router.put("/admin/telecallers/:id", t.setTelecaller);
router.delete("/admin/telecallers/:id", t.removeTelecaller);
router.get("/admin/telecallers/:id", t.getTelecaller);
router.post("/admin/telecallers/:id/leaves", t.addLeave);
router.delete("/admin/telecallers/:id/leaves/:leaveId", t.removeLeave);
router.patch("/admin/telecallers/:id/leaves/:leaveId", t.setLeaveStatus);
router.post("/admin/telecallers/:id/payslips", t.makePayslip);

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

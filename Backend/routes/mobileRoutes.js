const express = require("express");
const { protectAdmin, requireCrm, requireAccess } = require("../middleware/authMiddleware");
const { uploadDocument } = require("../middleware/uploadMiddleware");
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
// Web "Call" button: my own phone calls the lead. The app waits on /dial/next.
router.post("/dial", m.dialOnPhone);
router.get("/dial/next", m.nextDial);
router.post("/dial/:id/answer", m.answerDial);

// Manager-only call tasks and device admin (the handlers check the role)
router.get("/admin/tasks", requireAccess("assign.update"), m.listLeadTasks);
router.post("/admin/tasks", requireAccess("assign.update"), m.createTask);
router.post("/admin/tasks/:id/cancel", requireAccess("assign.update"), m.cancelTask);
router.get("/admin/devices", requireAccess("devices.read"), m.listDevices);
router.get("/admin/devices/:id/numbers", requireAccess("devices.read"), m.getDeviceNumbers);
router.post("/admin/devices/:id/revoke", requireAccess("devices.update"), m.revokeDevice);
router.post("/admin/devices/:id/restore", requireAccess("devices.update"), m.restoreDevice);
router.delete("/admin/devices/:id", requireAccess("devices.delete"), m.deleteDevice);
router.get("/admin/telecallers", requireAccess("telecallers.read"), t.listTelecallers);
router.post("/admin/telecallers", requireAccess("telecallers.create"), t.createTelecaller);
router.put("/admin/telecallers/:id", requireAccess("telecallers.update"), t.setTelecaller);
router.delete("/admin/telecallers/:id", requireAccess("telecallers.delete"), t.removeTelecaller);
router.get("/admin/telecallers/:id", requireAccess("telecallers.read"), t.getTelecaller);
router.post("/admin/telecallers/:id/leaves", requireAccess("leaves.create"), t.addLeave);
router.delete("/admin/telecallers/:id/leaves/:leaveId", requireAccess("leaves.delete"), t.removeLeave);
router.patch("/admin/telecallers/:id/leaves/:leaveId", requireAccess("leaves.update"), t.setLeaveStatus);
router.post("/admin/telecallers/:id/pay", requireAccess("salary.create"), t.paySalary);
router.post("/admin/telecallers/:id/documents", requireAccess("papers.create"), uploadDocument("file", "File"), t.addDocument);
router.get("/admin/telecallers/:id/documents/:docId", requireAccess("papers.read"), t.getDocument);
router.delete("/admin/telecallers/:id/documents/:docId", requireAccess("papers.delete"), t.removeDocument);

// Leads (cursor-paged)
router.get("/leads", requireAccess("leads.read"), m.getLeads);
router.post("/leads", requireAccess("leads.create"), m.createLead);
router.get("/leads/:id", requireAccess("leads.read"), m.getLead);
router.post("/leads/:id/outcome", requireAccess("leads.update"), m.logOutcome);
router.post("/leads/from-call", requireAccess("leads.create"), m.convertCallToLead);

// Calls
router.post("/call-logs", m.syncCallLogs);
router.get("/calls", m.getCalls);

// Recordings (presigned direct-to-R2)
router.post("/recordings/presign", m.presignRecording);
router.post("/recordings/confirm", m.confirmRecording);
router.get("/recordings/:id/url", m.getRecordingUrl);

module.exports = router;

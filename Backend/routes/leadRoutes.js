const express = require("express");
const { protectAdmin, requireRole, requireCrm } = require("../middleware/authMiddleware");
const lead = require("../controllers/leadController");

const router = express.Router();

// Super admin and admins always; team members only with CRM access, and then
// limited to their own leads in the controller
router.use(protectAdmin, requireCrm);

router.get("/", lead.getLeads);
router.get("/stats/weekly", lead.getWeeklyStats);
router.get("/options", lead.getOptions);
router.put("/options", requireRole("super", "admin"), lead.updateOptions);
router.post("/", lead.createLead);
router.post("/import", lead.importLeads);
router.post("/bulk", lead.bulkUpdate);
router.get("/:id", lead.getLead);
router.put("/:id", lead.updateLead);
router.delete("/:id", requireRole("super", "admin"), lead.deleteLead);
router.post("/:id/activities", lead.addActivity);
router.delete("/:id/activities/:activityId", lead.deleteActivity);

module.exports = router;

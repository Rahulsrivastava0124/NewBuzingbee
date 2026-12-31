const express = require("express");
const { protectAdmin, requireAccess, requireCrm } = require("../middleware/authMiddleware");
const lead = require("../controllers/leadController");

const router = express.Router();

// Only users the super admin gives CRM access (admins have it by default). Everyone here
// can edit any lead; reassigning and deleting need the "All leads" switch
router.use(protectAdmin, requireCrm);

router.get("/", requireAccess("leads.read"), lead.getLeads);
router.get("/stats/weekly", requireAccess("leads.read"), lead.getWeeklyStats);
router.get("/options", lead.getOptions);
router.put("/options", requireAccess("crmSettings.update"), lead.updateOptions);
router.put("/view", requireAccess("leads.read"), lead.saveView); // their own arrows, not the leads
router.post("/", requireAccess("leads.create"), lead.createLead);
router.post("/import", requireAccess("import.create"), lead.importLeads);
router.post("/bulk", requireAccess("leads.update", "assign.update", "leads.delete"), lead.bulkUpdate); // which one: by the action
router.get("/:id", requireAccess("leads.read"), lead.getLead);
router.put("/:id", requireAccess("leads.update"), lead.updateLead);
router.delete("/:id", requireAccess("leads.delete"), lead.deleteLead);
router.post("/:id/activities", requireAccess("leads.update"), lead.addActivity);
router.delete("/:id/activities/:activityId", requireAccess("leads.update"), lead.deleteActivity);

module.exports = router;

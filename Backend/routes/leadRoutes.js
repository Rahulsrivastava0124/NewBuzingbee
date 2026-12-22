const express = require("express");
const { protectAdmin, requireAccess, requireCrm } = require("../middleware/authMiddleware");
const lead = require("../controllers/leadController");

const router = express.Router();

// Only users the super admin gives CRM access (admins have it by default). Everyone here
// can edit any lead; reassigning and deleting need the "All leads" switch
router.use(protectAdmin, requireCrm);

router.get("/", lead.getLeads);
router.get("/stats/weekly", lead.getWeeklyStats);
router.get("/options", lead.getOptions);
router.put("/options", requireAccess("crmSettings"), lead.updateOptions);
router.post("/", lead.createLead);
router.post("/import", lead.importLeads);
router.post("/bulk", lead.bulkUpdate);
router.get("/:id", lead.getLead);
router.put("/:id", lead.updateLead);
router.delete("/:id", requireAccess("allLeads"), lead.deleteLead);
router.post("/:id/activities", lead.addActivity);
router.delete("/:id/activities/:activityId", lead.deleteActivity);

module.exports = router;

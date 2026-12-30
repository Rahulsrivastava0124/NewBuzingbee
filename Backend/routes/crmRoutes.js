const express = require("express");
const { protectAdmin, requireCrm, requireAccess } = require("../middleware/authMiddleware");
const t = require("../controllers/crmTeamController");
const { getMyCompany, saveBilling } = require("../controllers/crmPlanController");
const { getAnalytics, getReport } = require("../controllers/crmAnalyticsController");

const router = express.Router();

router.use(protectAdmin, requireCrm);

router.get("/analytics", requireAccess("reports.read"), getAnalytics);
router.get("/reports", requireAccess("reports.read"), getReport);

// The rest is a client's own office. BuzingBee's people and roles are in its own panel
router.use((req, res, next) =>
  req.admin.crmOnly ? next() : res.status(403).json({ success: false, message: "Only a CRM client has this" }),
);

const ownerOnly = (req, res, next) =>
  req.admin.isOwner ? next() : res.status(403).json({ success: false, message: "Only the owner can see the plan" });
router.get("/company", ownerOnly, getMyCompany);
router.put("/company/billing", ownerOnly, saveBilling);

router.get("/team", requireAccess("team.read"), t.getTeam);
router.post("/team", requireAccess("team.create"), t.addPerson);
router.put("/team/:id", requireAccess("team.update"), t.editPerson);
router.delete("/team/:id", requireAccess("team.delete"), t.removePerson);
router.post("/roles", requireAccess("roles.create"), t.saveRole);
router.put("/roles/:id", requireAccess("roles.update"), t.saveRole);
router.delete("/roles/:id", requireAccess("roles.delete"), t.removeRole);

module.exports = router;

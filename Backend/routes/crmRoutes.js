const express = require("express");
const { protectAdmin, requireCrm, requireAccess } = require("../middleware/authMiddleware");
const t = require("../controllers/crmTeamController");
const { getAnalytics } = require("../controllers/crmAnalyticsController");

const router = express.Router();

router.use(protectAdmin, requireCrm);

router.get("/analytics", requireAccess("reports.read"), getAnalytics);

const ownerOnly = (req, res, next) =>
  req.admin.isOwner ? next() : res.status(403).json({ success: false, message: "Only the owner can see the plan" });
router.get("/company", ownerOnly, t.getMyCompany);

// BuzingBee's older admins had no say over accounts (only its super admin did); on a Bee
// Leads role it is the "Users" switch
router.get("/team", requireAccess("team.read"), t.getTeam);
router.post("/team", requireAccess("team.create"), t.addPerson);
router.put("/team/:id", requireAccess("team.update"), t.editPerson);
router.delete("/team/:id", requireAccess("team.delete"), t.removePerson);
router.post("/roles", requireAccess("roles.create"), t.saveRole);
router.put("/roles/:id", requireAccess("roles.update"), t.saveRole);
router.delete("/roles/:id", requireAccess("roles.delete"), t.removeRole);

module.exports = router;

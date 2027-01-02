const express = require("express");
const rateLimit = require("express-rate-limit");
const { protectAdmin, requireCrm, requireAccess } = require("../middleware/authMiddleware");
const { uploadBlogImage, uploadLogo, uploadTemplateFiles, uploadChatFile } = require("../middleware/uploadMiddleware");
const t = require("../controllers/crmTeamController");
const { setLogo } = require("../controllers/companyController");
const { getMyCompany, saveBilling } = require("../controllers/crmPlanController");
const w = require("../controllers/crmWhatsappController");
const c = require("../controllers/crmCampaignController");
const f = require("../controllers/crmFacebookController");
const { askSupport } = require("../controllers/crmSupportController");
const { getNotices, readNotices, clearNotices } = require("../controllers/crmNoticeController");
const { getAnalytics, getReport, getDashboard, saveWidgets } = require("../controllers/crmAnalyticsController");

const forms = require("../controllers/crmFormController");
const router = express.Router();

router.use(protectAdmin, requireCrm);

router.get("/analytics", requireAccess("reports.read"), getAnalytics);
router.get("/reports", requireAccess("reports.read"), getReport);

// The rest is a client's own office. BuzingBee's people and roles are in its own panel
router.use((req, res, next) =>
  req.admin.crmOnly ? next() : res.status(403).json({ success: false, message: "Only a CRM client has this" }),
);

router.get("/dashboard", requireAccess("leads.read"), getDashboard);
router.put("/dashboard/widgets", requireAccess("leads.read"), saveWidgets);

// Anyone may ask BuzingBee for help, a few times an hour
router.post(
  "/support",
  rateLimit({ windowMs: 60 * 60 * 1000, max: 10, keyGenerator: (req) => String(req.admin.id), message: { success: false, message: "You have sent many messages. Please call us instead." } }),
  askSupport,
);

// Everyone's own bell; what is in it goes by their role (services/notices.js)
router.get("/notices", getNotices);
router.put("/notices/read", readNotices);
router.put("/notices/clear", clearNotices);

const ownerOnly = (req, res, next) =>
  req.admin.isOwner ? next() : res.status(403).json({ success: false, message: "Only the owner can open or change this" });
router.get("/company", ownerOnly, getMyCompany);
router.put("/company/billing", ownerOnly, saveBilling);
router.post("/company/logo", ownerOnly, uploadLogo, setLogo);
router.delete("/company/logo", ownerOnly, setLogo);

router.get("/team", requireAccess("team.read"), t.getTeam);
router.post("/team", requireAccess("team.create"), t.addPerson);
router.put("/team/:id", requireAccess("team.update"), t.editPerson);
router.delete("/team/:id", requireAccess("team.delete"), t.removePerson);
router.post("/roles", requireAccess("roles.create"), t.saveRole);
router.put("/roles/:id", requireAccess("roles.update"), t.saveRole);
router.delete("/roles/:id", requireAccess("roles.delete"), t.removeRole);

// Their own WhatsApp numbers, joined through Meta
router.get("/whatsapp", requireAccess("whatsapp.read"), w.getWhatsApp);
router.post("/whatsapp/connect", requireAccess("whatsapp.update"), w.connect);
router.post("/whatsapp/finish", requireAccess("whatsapp.update"), w.tryAgain);
router.put("/whatsapp/numbers/:id/main", requireAccess("whatsapp.update"), w.chooseMain);
router.get("/whatsapp/numbers/:id/health", requireAccess("whatsapp.read"), w.getHealth);
router.get("/whatsapp/numbers/:id/profile", requireAccess("whatsapp.read"), w.getProfile);
router.put("/whatsapp/numbers/:id/profile", requireAccess("whatsapp.update"), uploadBlogImage.single("photo"), w.setProfile);
router.delete("/whatsapp/numbers/:id", requireAccess("whatsapp.update"), w.disconnect);
router.get("/whatsapp/wallet", requireAccess("whatsapp.update"), w.getWallet);
router.put("/whatsapp/wallet", requireAccess("whatsapp.update"), w.setWallet);
router.get("/forms", requireAccess("crmSettings.update"), forms.listForms);
router.post("/forms", requireAccess("crmSettings.update"), forms.createForm);
router.put("/forms/:id", requireAccess("crmSettings.update"), forms.updateForm);
router.delete("/forms/:id", requireAccess("crmSettings.update"), forms.deleteForm);
router.get("/whatsapp/spend", requireAccess("whatsapp.update"), w.getSpend);
router.put("/whatsapp/welcome", requireAccess("whatsapp.update"), c.needsPlan("Automation"), w.saveWelcome);
router.put("/whatsapp/follow-up", requireAccess("whatsapp.update"), c.needsPlan("Automation"), w.saveFollowUp);
router.get("/whatsapp/templates", requireAccess("templates.read"), w.listTemplates);
router.post("/whatsapp/templates", requireAccess("templates.create"), uploadTemplateFiles, w.createTemplate);
router.post("/whatsapp/templates/check", requireAccess("templates.create"), w.checkTemplate);
router.get("/whatsapp/library", requireAccess("templates.create"), w.listReady);
router.post("/whatsapp/library", requireAccess("templates.create"), w.createReady);
// changing one is making it again, for Meta and for a role
router.put("/whatsapp/templates/:id", requireAccess("templates.create"), uploadTemplateFiles, w.updateTemplate);
router.delete("/whatsapp/templates/:id", requireAccess("templates.delete"), w.deleteTemplate);
router.get("/whatsapp/chats", requireAccess("messages.read"), w.listChats);
router.get("/whatsapp/chats/:phone", requireAccess("messages.read"), w.getChat);
router.get("/whatsapp/messages/:id/file", requireAccess("messages.read"), w.getFile);
router.post("/whatsapp/messages", requireAccess("messages.create"), uploadChatFile, w.sendMessage);

// Offers to many leads. Making and sending them is in the Grow plan
router.get("/campaigns", requireAccess("campaigns.read"), c.listCampaigns);
router.post("/campaigns", requireAccess("campaigns.create"), c.needsPlan("Campaigns"), c.saveCampaign);
router.post("/campaigns/count", requireAccess("campaigns.create", "campaigns.update"), c.countPeople);
router.get("/campaigns/:id", requireAccess("campaigns.read"), c.getCampaign);
router.put("/campaigns/:id", requireAccess("campaigns.update"), c.needsPlan("Campaigns"), c.saveCampaign);
router.post("/campaigns/:id/stop", requireAccess("campaigns.update"), c.stopCampaign);
router.post("/campaigns/:id/resume", requireAccess("campaigns.update"), c.needsPlan("Campaigns"), c.resumeCampaign);
router.delete("/campaigns/:id", requireAccess("campaigns.delete"), c.deleteCampaign);

// Their Facebook Pages: what people fill in on their ads becomes leads
router.get("/facebook", requireAccess("leadAds.read"), f.getPages);
router.post("/facebook/connect", requireAccess("leadAds.update"), f.connect);
router.put("/facebook/:id", requireAccess("leadAds.update"), f.editPage);
router.delete("/facebook/:id", requireAccess("leadAds.update"), f.disconnect);

module.exports = router;

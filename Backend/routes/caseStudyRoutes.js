const express = require("express");
const {
  addCaseStudy,
  getAllCaseStudies,
  getCaseStudyById,
  getCaseStudyBySlug,
  updateCaseStudy,
  deleteCaseStudy,
  getCaseStudyStats,
} = require("../controllers/caseStudyController");
const { protectAdmin, optionalAdmin, publicUnless, requireAccess } = require("../middleware/authMiddleware");
const { uploadBlogImage } = require("../middleware/uploadMiddleware");

const router = express.Router();
// Case studies are public content: only users with the Content feature may write them
const editor = (action) => [protectAdmin, requireAccess(`caseStudies.${action}`)];
const reader = [optionalAdmin, publicUnless("caseStudies.read")]; // drafts too, for those who may read them

// Public
router.get("/", reader, getAllCaseStudies);
router.get("/slug/:slug", reader, getCaseStudyBySlug);

// Protected
router.get("/stats", editor("read"), getCaseStudyStats);
router.post("/", editor("create"), uploadBlogImage.single("image"), addCaseStudy);
router.get("/:id", reader, getCaseStudyById);
router.put(
  "/:id",
  editor("update"),
  uploadBlogImage.single("image"),
  updateCaseStudy,
);
router.delete("/:id", editor("delete"), deleteCaseStudy);

module.exports = router;

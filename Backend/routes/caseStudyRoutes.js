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
const { protectAdmin, optionalAdmin, requireAccess } = require("../middleware/authMiddleware");
const { uploadBlogImage } = require("../middleware/uploadMiddleware");

const router = express.Router();
// Case studies are public content: only users with the Content feature may write them
const contentEditor = [protectAdmin, requireAccess("content")];

// Public
router.get("/", optionalAdmin, getAllCaseStudies);
router.get("/slug/:slug", optionalAdmin, getCaseStudyBySlug);

// Protected
router.get("/stats", protectAdmin, getCaseStudyStats);
router.post("/", contentEditor, uploadBlogImage.single("image"), addCaseStudy);
router.get("/:id", optionalAdmin, getCaseStudyById);
router.put(
  "/:id",
  contentEditor,
  uploadBlogImage.single("image"),
  updateCaseStudy,
);
router.delete("/:id", contentEditor, deleteCaseStudy);

module.exports = router;

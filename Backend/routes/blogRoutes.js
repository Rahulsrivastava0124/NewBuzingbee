const express = require("express");
const {
  addBlog,
  getAllBlogs,
  getBlogById,
  getBlogBySlug,
  updateBlog,
  deleteBlog,
  getBlogStats,
  getBlogViewsDaily,
} = require("../controllers/blogController");
const { protectAdmin, optionalAdmin, publicUnless, requireAccess } = require("../middleware/authMiddleware");
const { uploadBlogImage } = require("../middleware/uploadMiddleware");
const { uploadBlogImageAndGetUrl } = require("../services/storageService");

const router = express.Router();
// Blogs are public content: only users with the Content feature may write them
const editor = (action) => [protectAdmin, requireAccess(`blogs.${action}`)];
const reader = [optionalAdmin, publicUnless("blogs.read")]; // drafts too, for those who may read them

router.post("/add", editor("create"), uploadBlogImage.single("image"), addBlog);
router.get("/all", reader, getAllBlogs);

// REST-style endpoints used by frontend
router.get("/stats", editor("read"), getBlogStats);
// Before "/:id" so "views" is not read as a blog id
router.get("/views/daily", editor("read"), getBlogViewsDaily);
router.post(
  "/upload-image",
  editor("create"),
  uploadBlogImage.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Image file is required",
        });
      }

      const imageUrl = await uploadBlogImageAndGetUrl(req, req.file);

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully",
        imageUrl,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to upload image",
        error: error.message,
      });
    }
  },
);
router.get("/", reader, getAllBlogs); // Public: published only unless an admin token is sent
router.get("/slug/:slug", reader, getBlogBySlug); // Public endpoint for fetching single blog by slug
router.get("/:id", reader, getBlogById); // Public endpoint for fetching single blog
router.post("/", editor("create"), uploadBlogImage.single("image"), addBlog);
router.put("/:id", editor("update"), uploadBlogImage.single("image"), updateBlog);
router.delete("/:id", editor("delete"), deleteBlog);

module.exports = router;

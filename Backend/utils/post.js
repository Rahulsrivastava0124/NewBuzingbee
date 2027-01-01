// What blog posts and case studies share
const { uploadBlogImageAndGetUrl } = require("../services/storageService");

const normalizeTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags))
    return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === "string") {
    return tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
};

const buildImageUrlFromFile = async (req) => {
  if (!req.file) return "";
  return uploadBlogImageAndGetUrl(req, req.file);
};

module.exports = { normalizeTags, buildImageUrlFromFile };

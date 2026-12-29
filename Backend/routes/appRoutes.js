// The field app's installer on our own domain, https://api.buzingbee.com/app, so the link
// people share never shows where the file is stored. Public: the app itself needs a sign-in.
const { pipeline } = require("stream");
const express = require("express");
const rateLimit = require("express-rate-limit");
const storage = require("../services/storageService");

const router = express.Router();

// Each download is about 32 MB; a phone may ask for it in a few parts
const downloadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many downloads. Try again later." },
});

const unavailable = (res, error) => {
  if (error?.$metadata?.httpStatusCode === 416) return res.status(416).end();
  console.error("[app] installer unavailable:", error.message);
  return res.status(503).json({ success: false, message: "The app can't be downloaded right now. Try again later." });
};

// What the newest build is; the app compares it with its own to offer an update
router.get("/version", async (_req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, ...(await storage.getAppRelease()) });
  } catch (error) {
    return unavailable(res, error);
  }
});

router.get("/", downloadLimiter, async (req, res) => {
  try {
    const file = await storage.openAppInstaller(req.headers.range);
    res.status(file.ContentRange ? 206 : 200).set({
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="BuzingBee.apk"',
      "Content-Length": String(file.ContentLength),
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-cache",
      ...(file.ETag && { ETag: file.ETag }),
      ...(file.ContentRange && { "Content-Range": file.ContentRange }),
    });
    if (req.method === "HEAD") {
      file.Body.destroy();
      return res.end();
    }
    // stops reading from storage when the phone cancels the download
    return pipeline(file.Body, res, () => {});
  } catch (error) {
    return unavailable(res, error);
  }
});

module.exports = router;

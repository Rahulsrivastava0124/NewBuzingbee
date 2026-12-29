// npm run app:upload — puts the field app's newest release build behind the link
// that the CRM shares ("Get the app"). Build it first: see BuzingBeeApp/README.md.
require("dotenv").config({ path: require("path").join(__dirname, ".env"), quiet: true });
const fs = require("fs");
const path = require("path");
const { uploadAppInstaller } = require("./services/storageService");

const APK = path.join(__dirname, "../BuzingBeeApp/android/app/build/outputs/apk/release/app-release.apk");

(async () => {
  const url = await uploadAppInstaller(fs.readFileSync(APK));
  console.log(`Uploaded, built ${fs.statSync(APK).mtime.toLocaleString("en-IN")}: ${url}`);
})().catch((error) => {
  console.error("App upload failed:", error.message);
  process.exit(1);
});

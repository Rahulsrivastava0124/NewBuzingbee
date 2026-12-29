// npm run app:upload — puts the field app's newest release build behind the link
// that the CRM shares, and offers it as an update inside the app. Build it first with `npm run release` in BuzingBeeApp.
require("dotenv").config({ path: require("path").join(__dirname, ".env"), quiet: true });
const fs = require("fs");
const path = require("path");
const { uploadAppInstaller } = require("./services/storageService");

const CONFIG = path.join(__dirname, "../BuzingBeeApp/app.json");
const APK = path.join(__dirname, "../BuzingBeeApp/android/app/build/outputs/apk/release/BuzingBee.apk");

(async () => {
  const { version, android } = JSON.parse(fs.readFileSync(CONFIG, "utf8")).expo;
  // A version raised after the build would tell every phone to update, forever
  if (fs.statSync(APK).mtime < fs.statSync(CONFIG).mtime) {
    throw new Error("app.json changed after this build. Run `npm run release` in BuzingBeeApp again.");
  }
  await uploadAppInstaller(fs.readFileSync(APK), { version, versionCode: android.versionCode });
  console.log(`Uploaded version ${version} (${android.versionCode}): https://api.buzingbee.com/app`);
})().catch((error) => {
  console.error("App upload failed:", error.message);
  process.exit(1);
});

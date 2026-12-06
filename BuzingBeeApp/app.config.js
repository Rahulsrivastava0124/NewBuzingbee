// Extends app.json. Push needs Firebase's google-services.json (download it from
// the Firebase console into this folder). It's only referenced when present, so
// builds keep working before Firebase is set up — push just stays off.
const fs = require("fs");
const path = require("path");

module.exports = ({ config }) => {
  const googleServices = path.join(__dirname, "google-services.json");
  if (!fs.existsSync(googleServices)) return config;
  return { ...config, android: { ...config.android, googleServicesFile: "./google-services.json" } };
};

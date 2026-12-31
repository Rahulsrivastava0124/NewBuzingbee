// One-time: before phones reported their Android ID, every reinstall of the
// field app added the same phone again. This merges the rows of one user's phone
// (same user + same model) into the most recently active one: its calls move
// over, and the old rows are deleted. A user with two phones of the same model
// would be merged too, so read the dry run first.
//
//   node utils/mergeDuplicateDevices.js          dry run: lists the merges, changes nothing
//   node utils/mergeDuplicateDevices.js --apply  merges
//
// Uses MONGO_URI from .env.
if (require.main === module) require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true }); // before the models
const Device = require("../models/Device");
const CallRecord = require("../models/CallRecord");
const { acrossCompanies } = require("./tenant");
require("../models/Admin"); // for populate

const lastActive = (d) => new Date(d.lastHeartbeatAt || d.lastSeenAt || 0).getTime();

// Groups of rows that are the same phone, newest (the one to keep) first.
const duplicateGroups = (devices) => {
  const groups = new Map();
  for (const d of devices) {
    const key = `${d.admin}|${(d.model || "").toLowerCase()}`;
    if (!d.model) continue; // nothing to tell phones apart by
    groups.set(key, [...(groups.get(key) || []), d]);
  }
  return [...groups.values()].filter((g) => g.length > 1).map((g) => [...g].sort((a, b) => lastActive(b) - lastActive(a)));
};

const merge = async ({ apply }) => {
  const devices = await Device.find().populate("admin", "username").lean();
  const groups = duplicateGroups(devices.map((d) => ({ ...d, admin: d.admin?._id || d.admin, owner: d.admin?.username })));
  const report = [];
  for (const [keep, ...drop] of groups) {
    report.push(`${keep.owner || keep.admin} · ${keep.deviceName || keep.model}: keep 1, merge ${drop.length}`);
    if (!apply) continue;
    for (const old of drop) {
      // Calls move to the kept row; one it already has (same call-log id) is a duplicate.
      const calls = await CallRecord.find({ device: old._id }).select("_id sourceCallId").lean();
      for (const c of calls) {
        try {
          await CallRecord.updateOne({ _id: c._id }, { $set: { device: keep._id } });
        } catch (err) {
          if (err?.code !== 11000) throw err;
          await CallRecord.deleteOne({ _id: c._id });
        }
      }
      // Keep the earliest consent given on this phone.
      if (old.consentRecordingAt && !keep.consentRecordingAt) {
        await Device.updateOne({ _id: keep._id }, { $set: { consentRecordingAt: old.consentRecordingAt } });
        keep.consentRecordingAt = old.consentRecordingAt;
      }
      await Device.deleteOne({ _id: old._id });
    }
  }
  return report;
};

module.exports = { duplicateGroups, merge };

if (require.main === module) {
  const { connect, disconnect } = require("./databases");
  const apply = process.argv.includes("--apply");
  (async () => {
    await connect();
    const report = await acrossCompanies(() => merge({ apply }));
    console.log(report.length ? report.join("\n") : "No duplicate phones.");
    if (report.length) console.log(apply ? "Merged." : "Dry run. Run with --apply to merge.");
    await disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

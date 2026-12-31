// Copies the clients' side of BuzingBee's database (MONGO_URI) into the CRM's own (CRM_MONGO_URI):
// companies with their people, leads, calls, phones, settings, counters and bills. Records stay as
// they are, ids included. It only reads the first one and deletes nothing in either, so it can run
// again: it takes what is missing and what was changed later than the copy.
//   node utils/moveCrm.js           counts only, changes nothing
//   node utils/moveCrm.js --apply
const { HOME_ID } = require("./tenant");
const { crmName } = require("./databases");

const OURS = { company: { $nin: [HOME_ID, null] } }; // a client's record, not BuzingBee's back office's
const WHAT = {
  companies: {},
  companybills: {},
  admins: OURS,
  roles: OURS,
  leads: OURS,
  callrecords: OURS,
  calltasks: OURS,
  recordings: OURS,
  devices: OURS,
  leaves: OURS,
  payslips: OURS,
  telecallerdocuments: OURS,
  facebookpages: OURS,
  facebookleads: OURS,
  whatsappaccounts: OURS,
  whatsappmessages: OURS,
  whatsappcampaigns: OURS,
  whatsappcampaignpeople: OURS,
  auditlogs: OURS,
  settings: { key: /^[0-9a-f]{24}:/ },
  counters: { key: /^([0-9a-f]{24}:|crm-invoice-)/ },
};

// from, to: databases of the plain MongoDB driver. Says, for each collection, how many records
// belong to clients, how many of them are not in the CRM's yet (or older there), and how many the
// CRM's has that the first one doesn't
const copy = async (from, to, { apply }) => {
  const found = {};
  for (const [name, which] of Object.entries(WHAT)) {
    const there = new Map((await to.collection(name).find({}, { projection: { updatedAt: 1, seq: 1 } }).toArray()).map((d) => [String(d._id), d]));
    const docs = await from.collection(name).find(which).toArray();
    const newer = docs.filter((d) => {
      const copied = there.get(String(d._id));
      return !copied || (d.updatedAt || 0) > (copied.updatedAt || 0) || (d.seq || 0) > (copied.seq || 0);
    });
    if (apply) for (const d of newer) await to.collection(name).replaceOne({ _id: d._id }, d, { upsert: true });
    const ids = new Set(docs.map((d) => String(d._id)));
    found[name] = { clients: docs.length, toCopy: newer.length, onlyInCrm: [...there.keys()].filter((id) => !ids.has(id)).length };
  }
  return found;
};

module.exports = { copy, WHAT };

if (require.main === module) {
  require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true });
  const { MongoClient } = require("mongodb");
  const apply = process.argv.includes("--apply");
  (async () => {
    if (!process.env.MONGO_URI || !process.env.CRM_MONGO_URI) throw new Error("Set MONGO_URI and CRM_MONGO_URI in Backend/.env");
    const [from, to] = [process.env.MONGO_URI, process.env.CRM_MONGO_URI].map((uri) => new MongoClient(uri, { serverSelectionTimeoutMS: 15000 }));
    await Promise.all([from.connect(), to.connect()]);
    console.log(apply ? "Copied:" : "Would copy (run with --apply):");
    console.table(await copy(from.db(), to.db(crmName(process.env.CRM_MONGO_URI).dbName), { apply }));
    await Promise.all([from.close(), to.close()]);
  })().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

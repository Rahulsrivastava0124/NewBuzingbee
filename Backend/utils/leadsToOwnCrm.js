// Moves the leads, telecallers, calls and phones BuzingBee's back office had before into its own
// CRM account (the client marked `own`), as they are: numbers, dates and history stay.
// The office people stay behind, so a lead of theirs is given to nobody and its timeline says
// whose it was. Safe to run again: it takes only what is still in the back office.
//   node utils/leadsToOwnCrm.js           counts only, changes nothing
//   node utils/leadsToOwnCrm.js --apply
if (require.main === module) require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true }); // before the models
const { Types } = require("mongoose");
const Admin = require("../models/Admin");
const Counter = require("../models/Counter");
const Lead = require("../models/Lead");
const Settings = require("../models/Settings");
const { getLeadOptions } = require("../services/leadOptions");
const { leadsCompany } = require("../services/enquiryToLead");
const { HOME_ID, inCompany, isHomeId, companyKey } = require("./tenant");
const { apart } = require("./databases");

// A telecaller's work goes with them, all of it
const WORK = ["CallRecord", "CallTask", "Recording", "Device", "Leave", "Payslip", "TelecallerDocument"].map((m) => require(`../models/${m}`));
const HOME = { company: { $in: [HOME_ID, null] } };

// What the CRM offers on a lead: its own lists stay, with what the moved leads use added
const addOptions = async (company) => {
  const theirs = await inCompany(HOME_ID, () => getLeadOptions());
  await inCompany(company, async () => {
    const key = companyKey("main");
    const mine = (await Settings.findOne({ key }).lean())?.leadOptions || {};
    const lists = Object.entries(theirs).filter(([, list]) => Array.isArray(list));
    const next = lists.map(([name, list]) => {
      const kept = mine[name] || [];
      return [`leadOptions.${name}`, kept.length ? [...kept, ...list.filter((o) => !kept.some((k) => k.value === o.value))] : list];
    });
    await Settings.updateOne({ key }, { $set: Object.fromEntries(next) }, { upsert: true });
  });
};

// The next lead and the next employee number go on from the last one
const goOn = async (company, name) => {
  const seq = (await Counter.findOne({ key: name }).lean())?.seq || 0;
  await Counter.updateOne({ key: await inCompany(company, async () => companyKey(name)) }, { $max: { seq } }, { upsert: true });
};

// Straight to the collections: Mongoose refuses to move a record between companies, and "last
// changed" dates must stay
const run = async ({ apply }) => {
  if (apart) throw new Error("This moved records inside one database; the CRM has its own now (utils/moveCrm.js)");
  const company = await leadsCompany();
  if (isHomeId(company)) throw new Error("BuzingBee is not onboarded as a CRM client yet");
  const people = await Admin.collection.find(HOME).project({ username: 1, role: 1, telecaller: 1 }).toArray();
  const callers = people.filter(Admin.isTelecaller);
  const isCaller = new Set(callers.map((p) => String(p._id)));
  const nameOf = new Map(people.map((p) => [String(p._id), p.username]));
  const leads = await Lead.collection.find(HOME).project({ owner: 1 }).toArray();
  const mine = { ...HOME, admin: { $in: callers.map((p) => p._id) } };
  const work = await Promise.all(WORK.map(async (Model) => [Model.collection.collectionName, await Model.collection.countDocuments(mine)]));
  const found = { leads: leads.length, telecallers: callers.map((p) => p.username), ...Object.fromEntries(work) };
  if (!apply) return found;

  await addOptions(company);
  await Promise.all(["lead", "empId"].map((name) => goOn(company, name)));
  const to = { $set: { company } };
  // the telecallers first: a lead must never belong to someone who is not there
  await Admin.collection.updateMany({ ...HOME, _id: { $in: callers.map((p) => p._id) } }, to);
  for (const Model of WORK) await Model.collection.updateMany(mine, to);
  const at = new Date();
  for (const { _id, owner } of leads) {
    const stays = !owner || isCaller.has(String(owner));
    await Lead.collection.updateOne(
      { ...HOME, _id },
      stays
        ? to
        : {
            $set: { company, owner: null },
            // put first: the lists show the last one as "Last activity", and that stays what was really done
            $push: {
              activities: {
                $each: [{ _id: new Types.ObjectId(), type: "note", note: `Was with ${nameOf.get(String(owner)) || "someone who has left"} before the leads moved to the CRM.`, at, byName: "BuzingBee" }],
                $position: 0,
              },
            },
          },
    );
  }
  return found;
};

module.exports = { run };

if (require.main === module) {
  const { connect, disconnect } = require("./databases");
  const apply = process.argv.includes("--apply");
  (async () => {
    await connect({ autoIndex: false, autoCreate: false }); // counting changes nothing at all
    console.log(apply ? "Moved:" : "Would move (run with --apply):", await run({ apply }));
    await disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

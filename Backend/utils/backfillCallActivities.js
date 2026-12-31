// One-time: put SIM calls synced before calls were logged automatically on their
// lead's activity timeline. Timeline only: follow-up dates, stage and contact
// counts are left as they are. Calls the agent already logged by hand, or that
// are already on the timeline, are skipped, so running it twice is safe.
//
//   node utils/backfillCallActivities.js          dry run: counts only, changes nothing
//   node utils/backfillCallActivities.js --apply  writes the activities
//
// Uses MONGO_URI from .env.
if (require.main === module) require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true }); // before the models
const Lead = require("../models/Lead");
const CallRecord = require("../models/CallRecord");
const { acrossCompanies } = require("./tenant");
const Admin = require("../models/Admin");
const { _internals } = require("../controllers/mobileController");

const { agentLoggedCall, callNote, isContactCall } = _internals;

// The timeline entries a lead is missing for its calls (pure, for the check).
const missingActivities = (lead, calls, nameOf) => {
  const onTimeline = new Set(lead.activities.filter((a) => a.callRecord).map((a) => String(a.callRecord)));
  return calls
    .filter((c) => !onTimeline.has(String(c._id)) && !agentLoggedCall(lead, c, c.admin))
    .map((c) => ({
      type: isContactCall(c) ? "call" : "note",
      note: callNote(c),
      at: c.startedAt,
      by: c.admin,
      byName: nameOf(c.admin),
      auto: true,
      callRecord: c._id,
    }));
};

const backfill = async ({ apply }) => {
  const names = new Map((await Admin.find().select("username").lean()).map((a) => [String(a._id), a.username]));
  const nameOf = (id) => names.get(String(id)) || "";
  const leadIds = await CallRecord.distinct("lead", { lead: { $ne: null } });
  let added = 0;
  let leadsChanged = 0;
  for (const leadId of leadIds) {
    const lead = await Lead.findById(leadId).select("activities").lean();
    if (!lead) continue;
    const calls = await CallRecord.find({ lead: leadId }).sort({ startedAt: 1 }).lean();
    const entries = missingActivities(lead, calls, nameOf);
    if (!entries.length) continue;
    added += entries.length;
    leadsChanged += 1;
    // $push, not lead.save(): no validation of old lead data, no cadence changes
    if (apply) await Lead.updateOne({ _id: leadId }, { $push: { activities: { $each: entries } } });
  }
  return { leads: leadIds.length, leadsChanged, added };
};

module.exports = { missingActivities, backfill };

if (require.main === module) {
  const { connect, disconnect } = require("./databases");
  const apply = process.argv.includes("--apply");
  (async () => {
    await connect();
    const r = await acrossCompanies(() => backfill({ apply }));
    console.log(
      `${apply ? "Added" : "Would add"} ${r.added} call activit${r.added === 1 ? "y" : "ies"} to ${r.leadsChanged} of ${r.leads} lead(s) with synced calls.` +
        (apply ? "" : " Run with --apply to write them."),
    );
    await disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

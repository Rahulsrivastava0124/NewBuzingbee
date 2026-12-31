// Puts the website enquiries from before every enquiry became a lead into the CRM.
// Archived ones are left out. People who last wrote before OPEN_FROM go straight to Closed;
// a lead that was in the CRM already only gets a note. Run it once:
//   node utils/enquiriesToLeads.js           counts only, changes nothing
//   node utils/enquiriesToLeads.js --apply
if (require.main === module) require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true }); // before the models
const Enquiry = require("../models/Enquiry");
const Lead = require("../models/Lead");
const { createLeadFromEnquiry, leadsCompany } = require("../services/enquiryToLead");
const { inCompany } = require("./tenant");

const OPEN_FROM = new Date("2026-12-01T00:00:00+05:30");

const close = async (id) => {
  const lead = await Lead.findById(id);
  lead.set({ stage: "lost", lostReason: "other" }); // "other" is the one reason that is always in the list
  lead.activities.push({ type: "note", note: "Old enquiry, from before December 2026: added straight to Closed.", at: new Date(), byName: "Website" });
  await lead.save();
};

const run = async ({ apply }) => {
  const company = await leadsCompany();
  const [taken, before] = await inCompany(company, () =>
    Promise.all([Lead.distinct("enquiry", { enquiry: { $ne: null } }), Lead.distinct("_id")]),
  );
  const had = new Set(before.map(String));
  // oldest first, so a second enquiry lands on the lead of the first
  const waiting = await Enquiry.find({ status: { $ne: "archived" }, _id: { $nin: taken }, service: { $ne: "support" } }).sort({ createdAt: 1 });
  const failed = [];
  const lastAsked = new Map(); // new lead -> when that person last wrote
  let closed = 0;
  if (apply) {
    for (const enquiry of waiting) {
      try {
        const id = String((await createLeadFromEnquiry(enquiry))._id);
        if (!had.has(id)) lastAsked.set(id, enquiry.createdAt);
      } catch (error) {
        failed.push(`${enquiry._id}: ${error.message}`);
      }
    }
    // Only now: a closed lead would not take the same person's next enquiry
    for (const [id, at] of lastAsked) {
      if (at >= OPEN_FROM) continue;
      try {
        await inCompany(company, () => close(id));
        closed += 1;
      } catch (error) {
        failed.push(`closing lead ${id}: ${error.message}`);
      }
    }
  }
  return { waiting: waiting.length, created: lastAsked.size, closed, failed };
};

module.exports = { run };

if (require.main === module) {
  const { connect, disconnect } = require("./databases");
  const apply = process.argv.includes("--apply");
  (async () => {
    await connect({ autoIndex: false, autoCreate: false }); // counting changes nothing at all
    const r = await run({ apply });
    console.log(
      apply
        ? `${r.waiting} enquiries: ${r.created} new leads, ${r.closed} of them in Closed.`
        : `${r.waiting} enquiries are not in the CRM. Run with --apply to add them.`,
    );
    r.failed.forEach((f) => console.error("Failed", f));
    await disconnect();
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

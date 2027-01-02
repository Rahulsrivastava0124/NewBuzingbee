// Run: node controllers/leadController.check.js  (no database needed)
const assert = require("assert");
const Lead = require("../models/Lead");
const Enquiry = require("../models/Enquiry");
const Admin = require("../models/Admin");
const Counter = require("../models/Counter");
const Settings = require("../models/Settings");
const ctrl = require("./leadController");
const { HOME_ID, inCompany } = require("../utils/tenant");

const DAY = 86400000;
const ownerId = "64b000000000000000000001";
const otherId = "64b000000000000000000002";
// "Team" by the older switches: every lead to see and change, none to give away or delete
// a client's people: its owner, and someone who sells for it
const AT = { company: "64b0000000000000000000cc" };
const OWNER = { ...AT, role: "admin", isOwner: true };
const SELLER = { ...AT, role: "team", crmRole: { permissions: ["leads.create", "leads.read", "leads.update", "everyone.read", "import.create", "reports.read"] } };
const team = { admin: { id: ownerId, role: "team", username: "anshu", access: Admin.accessFor(SELLER) } };
const boss = { admin: { id: otherId, role: "admin", username: "rahul", access: Admin.accessFor(OWNER) } };

const fakeRes = () => {
  const res = { statusCode: 200 };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (b) => ((res.body = b), res);
  return res;
};
const call = async (fn, req) => {
  const res = fakeRes();
  await fn({ params: {}, query: {}, body: {}, ...req }, res);
  return res;
};

// Stub the database: saves are no-ops, queries return what each test sets up
const saved = [];
Lead.prototype.save = async function () {
  await this.validate();
  saved.push(this);
  return this;
};
Lead.prototype.populate = async function () {
  return this;
};
Counter.findOneAndUpdate = async () => ({ seq: 7 });
// Lead option lists: nothing saved yet (defaults); no industries typed on leads
let savedOptions = null;
Settings.findOne = () => ({ select: () => ({ lean: async () => (savedOptions ? { leadOptions: savedOptions } : null) }) });
Settings.updateOne = async (_q, update) => {
  savedOptions = update.$set.leadOptions;
};
Lead.distinct = async () => ["Food", " food ", "Retail", ""];
let usage = {};
Lead.countDocuments = async (q) => usage[JSON.stringify(q)] || 0;
// ownerId: team member with CRM access; otherId: super admin; noCrmId: team member without it
const noCrmId = "64b000000000000000000003";
const USERS = {
  [ownerId]: SELLER,
  [otherId]: OWNER,
  [noCrmId]: { ...AT, role: "team" },
};
Admin.findById = (id) => ({ select: () => ({ populate() { return this; }, lean: async () => USERS[String(id)] || null }) });
let lastQuery;
let found = null;
Lead.findOne = (q) => {
  lastQuery = q;
  const p = Promise.resolve(found);
  p.populate = () => p;
  p.select = () => p;
  return p;
};

// as BuzingBee's own team
inCompany(HOME_ID, async () => {
  // Cadence: Day 0 due now, then Day 1, 3, 6, 12, then nurture
  const t0 = new Date("2026-11-02T10:00:00Z");
  const lead = new Lead({ businessName: "Acme", owner: ownerId });
  await lead.validate();
  assert.ok(lead.nextFollowUpAt, "new lead has a follow-up due");
  for (const days of [1, 3, 6, 12]) {
    lead.logActivity({ type: "call", at: new Date(t0.getTime() + (lead.contactAttempts ? days * DAY : 0)) });
    if (lead.contactAttempts === 1) assert.strictEqual(lead.stage, "contacted");
    assert.strictEqual(lead.nextFollowUpAt.getTime(), t0.getTime() + days * DAY);
  }
  lead.logActivity({ type: "message", at: new Date(t0.getTime() + 12 * DAY) });
  assert.strictEqual(lead.nextFollowUpAt.getTime(), t0.getTime() + 42 * DAY, "nurture after the cadence");
  lead.logActivity({ type: "note", note: "x" });
  assert.strictEqual(lead.contactAttempts, 5, "notes are not contacts");

  // Closed leads stop follow-ups
  lead.doNotContact = true;
  await lead.validate();
  assert.strictEqual(lead.nextFollowUpAt, null);
  lead.doNotContact = false;
  await lead.validate();
  assert.ok(lead.nextFollowUpAt, "reopened lead gets a follow-up again");

  // Not qualified needs a reason; lost needs a reason; deal status follows stage
  const nq = new Lead({ businessName: "B", temperature: "not-qualified" });
  await assert.rejects(nq.validate(), /reason/);
  const won = new Lead({ businessName: "C", stage: "won" });
  await won.validate();
  assert.strictEqual(won.dealStatus, "won");
  assert.ok(won.qualifiedAt && won.meetingBookedAt && won.proposalSentAt);
  await assert.rejects(new Lead({ businessName: "D", stage: "lost" }).validate(), /lost/);

  // Create: validation, ID format, team member always owns their lead
  let res = await call(ctrl.createLead, { ...team, body: { businessName: " " } });
  assert.strictEqual(res.statusCode, 400);
  res = await call(ctrl.createLead, { ...team, body: { businessName: "Acme", owner: otherId, temperature: "hot" } });
  assert.strictEqual(res.statusCode, 201);
  assert.strictEqual(res.body.lead.leadId, "BB007");
  assert.strictEqual(String(res.body.lead.owner), ownerId);
  res = await call(ctrl.createLead, { ...boss, body: { businessName: "Acme", owner: ownerId } });
  assert.strictEqual(String(res.body.lead.owner), ownerId, "managers can assign");
  res = await call(ctrl.createLead, { ...boss, body: { businessName: "Acme", owner: "64b0000000000000000000ff" } });
  assert.strictEqual(res.statusCode, 400, "unknown owner rejected");
  res = await call(ctrl.createLead, { ...boss, body: { businessName: "Acme", owner: noCrmId } });
  assert.strictEqual(res.statusCode, 400, "owner without CRM access rejected");
  res = await call(ctrl.createLead, { ...team, body: { businessName: "Acme", temperature: "nope" } });
  assert.strictEqual(res.statusCode, 400, "bad enum is a 400");

  // Team members can edit anyone's lead, but cannot reassign
  found = null;
  res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body: { stage: "won" } });
  assert.strictEqual(res.statusCode, 404);
  found = new Lead({ businessName: "Theirs", owner: otherId });
  res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body: { contactPerson: "Asha" } });
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(found.contactPerson, "Asha");
  assert.strictEqual(String(found.owner), otherId, "editing keeps the owner");
  assert.strictEqual(lastQuery.owner, undefined, "not limited to their own leads");
  found = new Lead({ businessName: "Mine", owner: ownerId });
  res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body: { owner: otherId } });
  assert.strictEqual(res.statusCode, 403);
  res = await call(ctrl.updateLead, { ...boss, params: { id: otherId }, body: { owner: otherId } });
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(lastQuery.owner, undefined, "managers see all leads");

  // Activities
  found = new Lead({ businessName: "Mine", owner: ownerId });
  res = await call(ctrl.addActivity, { ...team, params: { id: otherId }, body: { type: "dance" } });
  assert.strictEqual(res.statusCode, 400);
  res = await call(ctrl.addActivity, { ...team, params: { id: otherId }, body: { type: "conversation", note: "Spoke" } });
  assert.strictEqual(res.statusCode, 201);
  assert.strictEqual(res.body.lead.activities[0].byName, "anshu");

  // Weekly numbers
  const now = new Date("2026-11-25T12:00:00");
  assert.strictEqual(ctrl.startOfWeek(now).getDay(), 1, "weeks start Monday");
  const wk = ctrl.weeklyNumbers(
    [
      { createdAt: now, firstContactAt: now, qualifiedAt: now, activities: [{ type: "conversation", at: now }, { type: "call", at: now }] },
      { createdAt: new Date("2026-11-01"), nextFollowUpAt: new Date("2026-11-20"), stage: "contacted", activities: [] },
    ],
    now,
  );
  assert.deepStrictEqual(
    [wk.prospects, wk.outreach, wk.conversations, wk.qualified, wk.followUpsDone, wk.followUpsOverdue, wk.followUps],
    [1, 1, 1, 1, 2, 1, 67],
  );

  // CSV import: free column names, unknown columns kept as a note, duplicates skipped
  const realFind = Lead.find;
  Lead.find = () => ({ select: () => ({ lean: async () => [{ phone: "+91 98765 43210", email: "old@x.com" }] }) });
  Admin.find = () => ({ select: () => ({ populate() { return this; }, lean: async () => [{ _id: ownerId, username: "Anshu", ...SELLER }] }) });
  saved.length = 0;
  res = await call(ctrl.importLeads, {
    ...boss,
    body: {
      rows: [
        { "Company Name": "Alpha Cafe", "Contact": "Ravi", "Mobile": "9000000001", "Stage": "Meeting booked", "Services": "SEO; Web Development", "Owner": "anshu", "City": "Dhanbad", "Remarks": "Call after 5" },
        { Company: "Dup by phone", Phone: "98765-43210" },
        { Company: "Dup by email", Email: "OLD@x.com" },
        { Company: "Same as row 2", Mobile: "9000000001" },
        { Contact: "No business" },
        { Company: "Bad stage", Stage: "maybe" },
        { Company: "Lost no reason", Stage: "lost" },
        { Company: "Beta", "Lead ID": "BB001", Deal: "Open", Budget: "₹25,000", "Next follow-up": "2026-12-10", "Do not contact": "no" },
      ],
    },
  });
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.created, 2);
  assert.deepStrictEqual(res.body.skipped.map((s) => s.row), [3, 4, 5]);
  assert.deepStrictEqual(res.body.failed.map((f) => f.row), [6, 7, 8]);
  const [alpha, beta] = saved;
  assert.strictEqual(alpha.businessName, "Alpha Cafe");
  assert.strictEqual(alpha.contactPerson, "Ravi");
  assert.strictEqual(alpha.stage, "meeting-booked");
  assert.deepStrictEqual([...alpha.services], ["seo", "web-development"]);
  assert.strictEqual(String(alpha.owner), ownerId, "owner matched by username");
  assert.strictEqual(alpha.activities[0].note, "Call after 5\nCity: Dhanbad", "free columns kept as a note");
  assert.strictEqual(beta.budget.amount, 25000);
  assert.strictEqual(beta.nextFollowUpAt.toISOString().slice(0, 10), "2026-12-10");
  assert.strictEqual(beta.activities.length, 0, "export-only columns are not notes");
  // team members always own what they import
  saved.length = 0;
  res = await call(ctrl.importLeads, { ...team, body: { rows: [{ Business: "Gamma", Owner: "someone" }] } });
  assert.strictEqual(res.body.created, 1);
  assert.strictEqual(String(saved[0].owner), ownerId);
  res = await call(ctrl.importLeads, { ...team, body: { rows: [] } });
  assert.strictEqual(res.statusCode, 400);
  Lead.find = realFind;

  // Master lists: defaults, industries seeded from leads, add/rename/remove rules
  res = await call(ctrl.getOptions, { ...team });
  assert.deepStrictEqual(res.body.options.sources.map((o) => o.value), ["hunter-x", "website", "referral", "other"]);
  assert.deepStrictEqual(res.body.options.industries.map((o) => o.label), ["food", "Retail"]);
  res = await call(ctrl.updateOptions, {
    ...boss,
    body: {
      sources: [
        { value: "hunter-x", label: "Hunter X Pro" }, // rename keeps the value
        { label: "Instagram" },
        { value: "referral", label: "Referral" },
      ], // website + other left out: locked, so they stay
      industries: [{ label: "Real Estate" }],
    },
  });
  assert.strictEqual(res.statusCode, 200);
  assert.deepStrictEqual(
    res.body.options.sources.map((o) => `${o.value}=${o.label}`),
    ["hunter-x=Hunter X Pro", "instagram=Instagram", "referral=Referral", "website=Website", "other=Other"],
  );
  assert.deepStrictEqual(res.body.options.industries, [{ value: "Real Estate", label: "Real Estate" }]);
  assert.strictEqual(res.body.options.lostReasons.length, 4, "lists not sent stay as they were");
  // an emptied or repeated name is refused: dropping it would take the option away unasked
  const kept = JSON.stringify(savedOptions);
  for (const [body, says] of [
    [{ stages: [{ value: "negotiation", label: " " }] }, /"Negotiation" needs a name/],
    [{ callOutcomes: [{ value: "busy", label: "Busy" }, { value: "no-answer", label: "busy" }] }, /"busy" is in the list twice/],
    [{ products: [{ label: "" }] }, /Give the new one a name/],
  ]) {
    res = await call(ctrl.updateOptions, { ...boss, body });
    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, says);
  }
  assert.strictEqual(JSON.stringify(savedOptions), kept);
  usage = { [JSON.stringify({ source: "instagram" })]: 3 };
  res = await call(ctrl.updateOptions, { ...boss, body: { sources: [{ value: "hunter-x", label: "Hunter X" }] } });
  assert.strictEqual(res.statusCode, 400);
  assert.match(res.body.message, /Instagram.*3 leads/);
  // New sources are accepted on leads; unknown ones are not
  res = await call(ctrl.createLead, { ...team, body: { businessName: "Insta Co", source: "instagram" } });
  assert.strictEqual(res.statusCode, 201);
  res = await call(ctrl.createLead, { ...team, body: { businessName: "X", source: "tiktok" } });
  assert.strictEqual(res.statusCode, 400);
  // Import matches sources by label
  Lead.find = () => ({ select: () => ({ lean: async () => [] }) });
  saved.length = 0;
  res = await call(ctrl.importLeads, { ...team, body: { rows: [{ Company: "Q", Source: "instagram", Industry: "real estate" }] } });
  assert.strictEqual(saved[0].source, "instagram");
  assert.strictEqual(saved[0].industry, "Real Estate");
  Lead.find = realFind;

  // Fields every lead comes with: renamed, asked for, hidden or removed, never added or lost
  const builtin = (value, label, more) => ({ value, label, ...more });
  res = await call(ctrl.updateOptions, {
    ...boss,
    body: {
      builtins: [builtin("email", "Work email", { required: true }), builtin("budget", "Budget", { required: true, removed: true }), builtin("phone", "Phone", { archived: true, removed: true }), builtin("source", "Lead source", { required: false }), { label: "Made up" }],
      fields: [{ label: "City", type: "text", required: true }],
    },
  });
  assert.strictEqual(res.statusCode, 200, res.body.message);
  const builtins = Object.fromEntries(res.body.options.builtins.map((o) => [o.value, o]));
  assert.strictEqual(res.body.options.builtins.length, 18, "always these 18");
  assert.deepStrictEqual(builtins.email, { value: "email", label: "Work email", required: true, archived: false, removed: false });
  assert.ok(!builtins.phone.archived && !builtins.phone.removed && builtins.source.required, "what the CRM works with stays");
  res = await call(ctrl.updateOptions, { ...boss, body: { fields: [{ label: "work email", type: "email" }] } });
  assert.match(res.body.message, /already a field called/);
  // a new lead needs them, except a removed one
  const full = { businessName: "Full Co", email: "a@b.co", custom: { city: "Dhanbad" } };
  for (const [body, says] of [[{ ...full, email: " " }, /Fill in Work email/], [{ ...full, custom: {} }, /Fill in City/], [full, null]]) {
    res = await call(ctrl.createLead, { ...team, body });
    assert.strictEqual(res.statusCode, says ? 400 : 201);
    if (says) assert.match(res.body.message, says);
  }
  // a saved one keeps what it had; one from before they were asked for can still be worked
  found = new Lead({ businessName: "Older", owner: ownerId });
  res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body: { contactPerson: "Asha", email: "" } });
  assert.strictEqual(res.statusCode, 200, res.body.message);
  res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body: { email: "a@b.co", custom: { city: "Ranchi" } } });
  assert.strictEqual(res.statusCode, 200);
  for (const body of [{ email: "" }, { custom: { city: "" } }]) {
    res = await call(ctrl.updateLead, { ...team, params: { id: otherId }, body });
    assert.strictEqual(res.statusCode, 400, "can't be emptied");
  }
  // the import knows the new name, and never waits for a missing one
  saved.length = 0;
  Lead.find = () => ({ select: () => ({ lean: async () => [] }) });
  res = await call(ctrl.importLeads, { ...team, body: { rows: [{ Company: "Q2", "Work email": "q@q.co", Meeting: "Monday" }, { Company: "Q3" }] } });
  assert.strictEqual(res.body.created, 2);
  assert.strictEqual(saved[0].email, "q@q.co");
  assert.strictEqual(saved[0].activities[0].note, "Meeting: Monday");
  Lead.find = realFind;
  await call(ctrl.updateOptions, { ...boss, body: { builtins: [builtin("email", "Email")], fields: [] } });

  // Bulk: team members may only move stages
  const bulkLeads = [new Lead({ businessName: "B1", owner: ownerId }), new Lead({ businessName: "B2", owner: ownerId })];
  let bulkFilter;
  Lead.find = async (q) => ((bulkFilter = q), bulkLeads);
  res = await call(ctrl.bulkUpdate, { ...team, body: { ids: [String(bulkLeads[0]._id)], action: "delete" } });
  assert.strictEqual(res.statusCode, 403, "team cannot bulk delete");
  res = await call(ctrl.bulkUpdate, { ...team, body: { ids: ["nope"], action: "stage", stage: "qualified" } });
  assert.strictEqual(res.statusCode, 400, "needs valid ids");
  const ids = bulkLeads.map((l) => String(l._id));
  res = await call(ctrl.bulkUpdate, { ...team, body: { ids, action: "stage", stage: "qualified" } });
  assert.strictEqual(res.body.count, 2);
  assert.strictEqual(bulkFilter.owner, undefined, "any lead");
  assert.ok(bulkLeads.every((l) => l.stage === "qualified"));
  res = await call(ctrl.bulkUpdate, { ...team, body: { ids, action: "stage", stage: "lost" } });
  assert.strictEqual(res.statusCode, 400, "lost needs a reason");
  res = await call(ctrl.bulkUpdate, { ...team, body: { ids, action: "stage", stage: "lost", lostReason: "budget" } });
  assert.ok(bulkLeads.every((l) => l.dealStatus === "lost"), "stage rules still run");
  res = await call(ctrl.bulkUpdate, { ...boss, body: { ids, action: "assign", owner: noCrmId } });
  assert.strictEqual(res.statusCode, 400, "owner needs CRM access");
  res = await call(ctrl.bulkUpdate, { ...boss, body: { ids, action: "assign", owner: otherId } });
  assert.ok(bulkLeads.every((l) => String(l.owner) === otherId));
  // the enquiries of deleted leads are finished with
  let archived;
  const realDistinct = Lead.distinct;
  Lead.distinct = async () => [null, otherId];
  Enquiry.updateMany = async (q, change) => (archived = [q._id.$in, change.status]);
  Lead.deleteMany = async (q) => ((bulkFilter = q), { deletedCount: q._id.$in.length });
  res = await call(ctrl.bulkUpdate, { ...boss, body: { ids, action: "delete" } });
  assert.strictEqual(res.body.count, 2);
  assert.strictEqual(bulkFilter.owner, undefined, "managers act on any lead");
  assert.deepStrictEqual(archived, [[otherId], "archived"]);
  Lead.distinct = realDistinct;

  // A lead whose website enquiry was verified says so; every other lead does not
  const fromSite = new Lead({ businessName: "S1", owner: ownerId, enquiry: otherId });
  Enquiry.distinct = async (_field, q) => q._id.$in.filter((id) => String(id) === otherId && q.phoneVerified);
  Lead.find = () => ({ slice: () => ({ populate: () => ({ sort: () => ({ limit: async () => [fromSite, bulkLeads[0]] }) }) }) });
  res = await call(ctrl.getLeads, boss);
  assert.deepStrictEqual(res.body.leads.map((l) => l.phoneVerified), [true, false]);
  Lead.find = realFind;

  // Stages: admins add, rename and reorder; new/contacted/won/lost always stay, in place
  res = await call(ctrl.updateOptions, {
    ...boss,
    body: {
      stages: [
        { value: "won", label: "Closed won" },
        { label: "Demo done", milestone: "meeting" },
        { value: "qualified", label: "Qualified", milestone: "qualified" },
        { value: "proposal-sent", label: "Proposal sent", milestone: "proposal" },
      ],
    },
  });
  assert.strictEqual(res.statusCode, 200, res.body.message);
  assert.deepStrictEqual(
    res.body.options.stages.map((st) => `${st.value}=${st.label}:${st.milestone}`),
    ["new=New:", "demo-done=Demo done:meeting", "qualified=Qualified:qualified", "proposal-sent=Proposal sent:proposal", "contacted=Contacted:", "won=Closed won:", "lost=Lost:"],
  );
  const order = res.body.options.stages.map((st) => st.value);
  assert.strictEqual(order[0], "new");
  assert.deepStrictEqual(order.slice(-2), ["won", "lost"]);
  assert.ok(order.includes("contacted"), "locked stage kept");
  assert.ok(!order.includes("meeting-booked") && !order.includes("negotiation"), "unused stages removed");
  res = await call(ctrl.updateOptions, {
    ...boss,
    body: { stages: [{ value: "qualified", label: "Q", milestone: "meeting" }, { value: "demo-done", label: "Demo", milestone: "meeting" }] },
  });
  assert.strictEqual(res.statusCode, 400, "a milestone marks one stage only");
  // Milestones follow the configured order: reaching "Demo done" books the meeting
  const staged = new Lead({ businessName: "S", owner: ownerId, stage: "demo-done" });
  await staged.validate();
  assert.ok(staged.meetingBookedAt && !staged.qualifiedAt, "qualified comes after demo-done now");
  const unknown = new Lead({ businessName: "S2", owner: ownerId, stage: "negotiation" });
  await assert.rejects(unknown.validate(), /Choose a stage/);

  // Custom lead fields: typed values, unknown keys dropped, empty values removed
  res = await call(ctrl.updateOptions, {
    ...boss,
    body: { fields: [{ label: "Team size", type: "number" }, { label: "Plan", type: "dropdown", options: ["Basic", "Pro"] }] },
  });
  assert.deepStrictEqual(res.body.options.fields.map((f) => `${f.value}:${f.type}`), ["team_size:number", "plan:dropdown"]);
  res = await call(ctrl.createLead, { ...team, body: { businessName: "C1", custom: { team_size: "12", plan: "pro", junk: "x" } } });
  assert.strictEqual(res.statusCode, 201, res.body.message);
  assert.deepStrictEqual(res.body.lead.custom, { team_size: 12, plan: "Pro" });
  res = await call(ctrl.createLead, { ...team, body: { businessName: "C2", custom: { plan: "Gold" } } });
  assert.strictEqual(res.statusCode, 400);
  assert.match(res.body.message, /Plan/);
  // A saved lead: what isn't changed isn't checked, so a choice or a source that isn't in the
  // lists doesn't stop someone from editing the rest
  found = Lead.hydrate({ _id: noCrmId, businessName: "App lead", owner: ownerId, stage: "new", temperature: "cold", source: "field", services: [], custom: { plan: "Old plan" } });
  res = await call(ctrl.updateLead, { ...boss, params: { id: noCrmId }, body: { services: ["seo"], custom: { plan: "Old plan", team_size: "3" } } });
  assert.strictEqual(res.statusCode, 200, res.body.message);
  assert.deepStrictEqual(res.body.lead.custom, { plan: "Old plan", team_size: 3 });
  for (const body of [{ source: "tiktok" }, { custom: { plan: "Gold" } }, { services: ["nothing"] }]) {
    assert.strictEqual((await call(ctrl.updateLead, { ...boss, params: { id: noCrmId }, body })).statusCode, 400);
  }
  found = null;
  // a field's type can't change once it exists
  res = await call(ctrl.updateOptions, { ...boss, body: { fields: [{ value: "team_size", label: "Headcount", type: "text" }] } });
  assert.strictEqual(res.body.options.fields[0].type, "number");
  // Import fills a custom field from a column with its name
  Lead.find = () => ({ select: () => ({ lean: async () => [] }) });
  saved.length = 0;
  res = await call(ctrl.importLeads, { ...team, body: { rows: [{ Company: "Imp", Headcount: "40" }] } });
  assert.strictEqual(saved[0].custom.team_size, 40);
  Lead.find = realFind;

  // A lead's owner and when they got it: kept while the owner stays, new with a new owner
  const given = Lead.hydrate({ _id: noCrmId, businessName: "G", owner: ownerId, stage: "new", temperature: "cold", assignedAt: t0 });
  given.set({ owner: ownerId, temperature: "hot" });
  await given.validate();
  assert.strictEqual(+given.assignedAt, +t0);
  given.set({ owner: otherId });
  await given.validate();
  assert.ok(given.assignedAt > t0);

  // The stage arrows someone arranged and made: saved on their own account, nothing odd let in
  let view;
  Admin.updateOne = async (q, u) => (view = [q._id, u.$set.leadView]);
  const own = { value: "own:today", label: " Today's leads ", date: "added", when: "today", junk: 1 };
  res = await call(ctrl.saveView, { ...team, body: { order: ["new"], hidden: [""], board: ["won"], own: [own] } });
  assert.strictEqual(res.statusCode, 200, res.body.message);
  assert.deepStrictEqual(view, [ownerId, { order: ["new"], hidden: [""], board: ["won"], own: [{ value: "own:today", label: "Today's leads", date: "added", when: "today", stage: [], temperature: "" }] }]);
  for (const stage of [["new", "won"], "new"]) { // several, or the one name an arrow from before has
    await call(ctrl.saveView, { ...team, body: { order: [], hidden: [], own: [{ ...own, stage }] } });
    assert.deepStrictEqual(view[1].own[0].stage, [].concat(stage));
  }
  res = await call(ctrl.saveView, { ...team, body: { order: [], hidden: [], board: [{ $gt: "" }], own: [] } });
  assert.strictEqual(res.statusCode, 400);
  for (const wrong of [{ label: " " }, { value: "new" }, { date: "createdAt" }, { when: "ever" }, { temperature: "boiling" }, { stage: { $gt: "" } }, { stage: [{ $gt: "" }] }]) {
    res = await call(ctrl.saveView, { ...team, body: { order: [], hidden: [], own: [{ ...own, ...wrong }] } });
    assert.strictEqual(res.statusCode, 400, JSON.stringify(wrong));
  }

  console.log("leads: all checks passed");
}).catch((err) => {
  console.error(err);
  process.exit(1);
});

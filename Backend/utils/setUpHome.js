// Runs once, when BuzingBee is onboarded as the first company: everything
// that was in the CRM before becomes BuzingBee's, and the two "unique in the whole
// database" rules become "unique in a company". Safe to run again.
const { HOME_ID } = require("./tenant");
const Admin = require("../models/Admin");
const Lead = require("../models/Lead");

const MODELS = [Admin, Lead, ...["CallRecord", "CallTask", "Recording", "Device", "Leave", "Payslip"].map((m) => require(`../models/${m}`))];

const dropIndex = async (Model, name) => {
  const indexes = await Model.collection.indexes().catch(() => []); // no collection yet
  if (indexes.some((i) => i.name === name)) await Model.collection.dropIndex(name);
};

const setUpHome = async () => {
  // Straight to the collection: "last changed" dates must stay (old won leads are paid by them)
  for (const Model of MODELS) await Model.collection.updateMany({ company: null }, { $set: { company: HOME_ID } });
  // The new rule first, so there is no moment without one
  await Admin.createIndexes();
  await Lead.createIndexes();
  await dropIndex(Admin, "username_1");
  await dropIndex(Lead, "leadId_1");
};

module.exports = { setUpHome };

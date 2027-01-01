// WhatsApp campaigns: one approved template to many leads. Who gets it is worked out here, and
// runCampaigns (every minute, from index.js) sends what is due. The rules are services/whatsappOffers.js.
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const Campaign = require("../models/WhatsAppCampaign");
const Person = require("../models/WhatsAppCampaignPerson");
const { hasFeature } = require("./crmPlans");
const { istClock } = require("./followUpDigest")._internals;
const { stopped, hadEnough } = require("./whatsappOffers");
const { KEY_IS_DEAD, filesFor, findTemplate, sendTemplate, toWhatsApp, valuesFor } = require("./whatsappSend");
const { view } = require("./whatsappTemplates");
const { acrossCompanies, inCompany } = require("../utils/tenant");

const DAY = 86400000;
const OPEN = { from: 9 * 60, until: 20 * 60 }; // offers go from 9 am to 8 pm, India time
const isOpen = (at) => {
  const { minutes } = istClock(at);
  return minutes >= OPEN.from && minutes < OPEN.until;
};
// Meta's codes for "too many for now": the same person again a minute later
const SLOW_DOWN = [4, 80007, 130429, 131048, 131056];

const isIn = (list, values) => !list.length || values.some((v) => list.includes(v));
const matches = (lead, { stages = [], sources = [], products = [], days = 0 }, now) =>
  isIn(stages, [lead.stage]) &&
  isIn(sources, [lead.source]) &&
  isIn(products, lead.services || []) &&
  (!days || now - lead.createdAt <= days * DAY);

// Why this person gets no offer, or "": the reasons are also what the screen counts
const whyNot = (lead, phone, stop, enough) => {
  if (!phone) return "noPhone";
  if (lead.doNotContact) return "doNotContact";
  if (stop.has(phone)) return "stopped";
  if (!lead.offers?.yes) return "noYes";
  return enough.has(phone) ? "enough" : "";
};

// Reads this company's leads once, and gives who an audience reaches: { people: [{ lead, phone }], left: { noYes: 3 } }
// ponytail: every lead is read; filter in the database when a client has more than some ten thousand
const reach = async (now = new Date()) => {
  const [leads, stop, enough] = await Promise.all([
    Lead.find().select("businessName contactPerson phone stage source services doNotContact offers createdAt").sort({ createdAt: -1 }).lean(),
    stopped(),
    hadEnough(null, now),
  ]);
  return (audience) => {
    const people = new Map();
    const left = {};
    const skip = (why) => (left[why] = (left[why] || 0) + 1);
    for (const lead of leads) {
      if (!matches(lead, audience, now)) continue;
      const phone = toWhatsApp(lead.phone);
      const why = whyNot(lead, phone, stop, enough);
      if (why) skip(why);
      else if (people.has(phone)) skip("same"); // two leads of one number: one message
      else people.set(phone, { lead, phone });
    }
    return { people: [...people.values()], left };
  };
};

const SKIPPED = {
  gone: "The lead was deleted",
  noPhone: "The number was changed",
  doNotContact: "Do not contact was switched on",
  stopped: "They wrote STOP",
  noYes: "They no longer say yes to offers",
  enough: "They already got 2 offers this week",
};
const LOST = "WhatsApp is not connected";
const UNSURE = "Stopped halfway, so it may or may not have gone";

const stop = (campaign, problem) => Campaign.updateOne({ _id: campaign._id, status: "sending" }, { $set: { status: "stopped", problem, doneAt: new Date() } });

// What it needs to go, or why it can't
const readyToSend = async (campaign) => {
  const company = await Company.findById(campaign.company).lean();
  if (!company || ["paused", "ended"].includes(Company.stateOf(company))) return { problem: "The CRM plan has ended" };
  if (!hasFeature(company.plan, "Campaigns")) return { problem: "Campaigns are not in this plan" };
  const account = await WhatsAppAccount.mainAccount();
  if (!account?.ready || account.lost) return { problem: LOST };
  let template;
  try {
    template = await findTemplate(account, campaign.template.id);
  } catch (error) {
    if (error.code !== KEY_IS_DEAD) throw error; // tried again in a minute
    await WhatsAppAccount.updateMany({ wabaId: account.wabaId }, { $set: { lost: true } });
    return { problem: LOST };
  }
  const problem = template ? view(template).cannotSendAlone : "Its template is no longer there";
  if (problem) return { problem };
  try {
    await filesFor(account, template); // before the first one, so a file that can't be read fails nobody's message
  } catch (error) {
    if (!error.meta) throw error;
    return { problem: error.message };
  }
  return { account, template };
};

// Everyone it goes to, written down once. Two servers doing this together write the same list
const list = async (campaign, now) => {
  const { people } = (await reach(now))(campaign.audience);
  for (const { lead, phone } of people) {
    await Person.updateOne(
      { campaign: campaign._id, phone },
      { $setOnInsert: { lead: lead._id, name: lead.contactPerson || lead.businessName, state: "waiting" } },
      { upsert: true },
    );
  }
  await Campaign.updateOne({ _id: campaign._id }, { $set: { listed: true } });
};

// Sends to one person already taken: "slow" when Meta wants a pause, "dead" when it no longer lets us in
const sendTo = async (person, campaign, { account, template }) => {
  const set = (state, more) => Person.updateOne({ _id: person._id }, { $set: { state, ...more } });
  // days can pass between writing the list and this
  const lead = await Lead.findById(person.lead).select("businessName contactPerson phone services owner doNotContact offers").lean();
  const phone = lead && toWhatsApp(lead.phone) === person.phone ? person.phone : null;
  const why = lead ? whyNot(lead, phone, await stopped(person.phone), await hadEnough(person.phone)) : "gone";
  if (why) return void (await set("skipped", { error: SKIPPED[why] }));
  try {
    const values = await valuesFor(lead, campaign.fills);
    const { id, error } = await sendTemplate(account, { template, phone, values, byName: campaign.byName, campaign: campaign._id });
    return void (await (error ? set("failed", { error }) : set("sent", { wamid: id || "" })));
  } catch (error) {
    if (!error.meta) {
      await set("failed", { error: UNSURE });
      throw error;
    }
    if (error.code === KEY_IS_DEAD || SLOW_DOWN.includes(error.code)) {
      await set("waiting");
      return error.code === KEY_IS_DEAD ? "dead" : "slow";
    }
    return void (await set("failed", { error: error.message }));
  }
};

const work = async (campaign, until, ahead) => {
  const now = new Date();
  if (campaign.status === "scheduled") await Campaign.updateOne({ _id: campaign._id, status: "scheduled" }, { $set: { status: "sending" } });
  const tools = await readyToSend(campaign);
  if (tools.problem) return stop(campaign, tools.problem);
  if (!campaign.listed) await list(campaign, now);

  while (Date.now() < until && isOpen(new Date(Date.now() + ahead))) {
    if (!(await Campaign.exists({ _id: campaign._id, status: "sending" }))) return undefined; // stopped by someone
    // taken before it is sent, so another server can't send it too
    const person = await Person.findOneAndUpdate({ campaign: campaign._id, state: "waiting" }, { $set: { state: "sending" } });
    if (!person) break;
    const answer = await sendTo(person, campaign, tools);
    if (answer === "dead") {
      await WhatsAppAccount.updateMany({ wabaId: tools.account.wabaId }, { $set: { lost: true } });
      return stop(campaign, LOST);
    }
    if (answer === "slow") return undefined;
  }

  // Taken long ago and never finished: a server went down in between. Not sent again
  await Person.updateMany({ campaign: campaign._id, state: "sending", updatedAt: { $lt: new Date(now - 10 * 60000) } }, { $set: { state: "failed", error: UNSURE } });
  if (await Person.exists({ campaign: campaign._id, state: { $in: ["waiting", "sending"] } })) return undefined;
  return Campaign.updateOne({ _id: campaign._id, status: "sending" }, { $set: { status: "completed", doneAt: new Date() } });
};

let running = false;
// Each client's own at the same time, one after another within a client
const runCampaigns = async (now = new Date()) => {
  if (running || !isOpen(now)) return;
  running = true;
  try {
    const due = await acrossCompanies(() => Campaign.find({ $or: [{ status: "sending" }, { status: "scheduled", sendAt: { $lte: now } }] }).sort({ sendAt: 1 }).lean());
    const byCompany = new Map();
    for (const c of due) byCompany.set(String(c.company), [...(byCompany.get(String(c.company)) || []), c]);
    const ahead = now - Date.now(); // 0, but for a check that says what time it is
    const until = Date.now() + 50000; // the rest in the next minute
    await Promise.all(
      [...byCompany].map(([company, campaigns]) =>
        inCompany(company, async () => {
          for (const c of campaigns) await work(c, until, ahead).catch((e) => console.error(`[campaigns] ${c._id} failed:`, e.message));
        }),
      ),
    );
  } finally {
    running = false;
  }
};

module.exports = { OPEN, isOpen, reach, runCampaigns };

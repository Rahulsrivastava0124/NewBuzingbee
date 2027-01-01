// The CRM, Campaigns: WhatsApp offers to many leads (sent by services/whatsappCampaigns.js)
const mongoose = require("mongoose");
const Company = require("../models/Company");
const WhatsAppAccount = require("../models/WhatsAppAccount");
const WhatsAppMessage = require("../models/WhatsAppMessage");
const Campaign = require("../models/WhatsAppCampaign");
const Person = require("../models/WhatsAppCampaignPerson");
const { hasFeature } = require("../services/crmPlans");
const { getLeadOptions } = require("../services/leadOptions");
const { isOpen, reach } = require("../services/whatsappCampaigns");
const { KEY_IS_DEAD, findTemplate, readFills } = require("../services/whatsappSend");
const { view } = require("../services/whatsappTemplates");
const { ok, created, bad, notFound, forbidden, fail } = require("../utils/respond");

const included = async (req, label = "Campaigns") => hasFeature((await Company.findById(req.admin.companyId).select("plan").lean())?.plan, label);
// For the routes that make or send something the plan has to have. What is already made can be looked at on any
const needsPlan = (label) => async (req, res, next) => {
  try {
    return (await included(req, label)) ? next() : forbidden(res, `${label} is not in your plan`);
  } catch (error) {
    return fail(res, "Could not check the plan", error);
  }
};

const find = (req) => (mongoose.isValidObjectId(req.params.id) ? Campaign.findById(req.params.id) : null);

// What became of the messages, for each campaign: { [id]: { people, waiting, skipped, delivered, read, replied, stops, failed } }
const countsOf = async (ids) => {
  const [people, messages] = await Promise.all([
    Person.aggregate([{ $match: { campaign: { $in: ids } } }, { $group: { _id: { campaign: "$campaign", state: "$state" }, n: { $sum: 1 } } }]),
    WhatsAppMessage.aggregate([
      { $match: { campaign: { $in: ids } } },
      { $group: { _id: { campaign: "$campaign", status: "$status" }, n: { $sum: 1 }, answers: { $sum: { $cond: [{ $ne: ["$answer", ""] }, 1, 0] } }, stops: { $sum: { $cond: [{ $eq: ["$answer", "stop"] }, 1, 0] } } } },
    ]),
  ]);
  const out = Object.fromEntries(ids.map((id) => [String(id), { people: 0, waiting: 0, skipped: 0, delivered: 0, read: 0, replied: 0, stops: 0, failed: 0 }]));
  for (const { _id, n } of people) {
    const c = out[_id.campaign];
    if (_id.state === "skipped") c.skipped += n;
    else c.people += n; // everyone it goes to
    if (["waiting", "sending"].includes(_id.state)) c.waiting += n;
    if (_id.state === "failed") c.failed += n;
  }
  for (const { _id, n, answers, stops } of messages) {
    const c = out[_id.campaign];
    if (["delivered", "read"].includes(_id.status)) c.delivered += n; // one that was read was delivered
    if (_id.status === "read") c.read += n;
    if (_id.status === "failed") c.failed += n;
    c.replied += answers;
    c.stops += stops;
  }
  return out;
};

const shown = ({ _id, name, template, audience, fills, status, sendAt, doneAt, problem, byName, createdAt }, counts) => ({
  id: String(_id), name, template, audience, fills, status, sendAt, doneAt, problem, byName, createdAt, counts,
});

// GET /crm/campaigns
// ponytail: the newest 500; pages when a client has made more
const listCampaigns = async (req, res) => {
  try {
    const [campaigns, open, account] = await Promise.all([Campaign.find().sort({ createdAt: -1 }).limit(500).lean(), included(req), WhatsAppAccount.mainAccount().select("ready lost").lean()]);
    const counts = await countsOf(campaigns.map((c) => c._id));
    // one that hasn't started: how many it would reach today
    const audience = campaigns.some((c) => ["draft", "scheduled"].includes(c.status)) && (await reach());
    for (const c of campaigns) if (["draft", "scheduled"].includes(c.status)) counts[c._id].people = audience(c.audience).people.length;
    return ok(res, { included: open, connected: Boolean(account?.ready && !account.lost), campaigns: campaigns.map((c) => shown(c, counts[c._id])) });
  } catch (error) {
    return fail(res, "Failed to load the campaigns", error);
  }
};

// GET /crm/campaigns/:id — with each person and what became of their message
// ponytail: the first 1000 people; pages when campaigns get bigger
const getCampaign = async (req, res) => {
  try {
    const campaign = await find(req)?.lean();
    if (!campaign) return notFound(res, "Campaign");
    const [counts, people, messages] = await Promise.all([
      countsOf([campaign._id]),
      Person.find({ campaign: campaign._id }).sort({ _id: 1 }).limit(1000).lean(),
      WhatsAppMessage.find({ campaign: campaign._id }).select("phone status error answer").lean(),
    ]);
    const of = new Map(messages.map((m) => [m.phone, m]));
    return ok(res, {
      campaign: shown(campaign, counts[campaign._id]),
      people: people.map((p) => {
        const m = of.get(p.phone);
        return { id: String(p._id), lead: p.lead, name: p.name, phone: p.phone, state: m?.status || p.state, error: p.error || m?.error || "", answer: m?.answer || "" };
      }),
    });
  } catch (error) {
    return fail(res, "Failed to load the campaign", error);
  }
};

const DAYS = [0, 7, 30, 90, 180, 365];
const readAudience = async (input = {}) => {
  const { stages, sources, products } = await getLeadOptions();
  const known = (list, chosen) => list.map((o) => o.value).filter((v) => Array.isArray(chosen) && chosen.includes(v));
  return {
    stages: known(stages, input?.stages),
    sources: [...known(sources, input?.sources), ...["call", "field"].filter((v) => Array.isArray(input?.sources) && input.sources.includes(v))], // the phone app's own two
    products: known(products, input?.products),
    days: DAYS.includes(input?.days) ? input.days : 0,
  };
};

// POST /crm/campaigns/count { audience } — how many get it, and how many don't and why
const countPeople = async (req, res) => {
  try {
    const { people, left } = (await reach())(await readAudience(req.body?.audience));
    return ok(res, { people: people.length, left });
  } catch (error) {
    return fail(res, "Could not count the leads", error);
  }
};

const FAR = 90 * 86400000;
// POST /crm/campaigns, PUT /crm/campaigns/:id
// { name, templateId, audience, fills, when: "draft" | "now" | "later", sendAt }
const saveCampaign = async (req, res) => {
  let account;
  try {
    const body = req.body || {};
    const campaign = req.params.id ? await find(req) : new Campaign({ byName: req.admin.username });
    if (!campaign) return notFound(res, "Campaign");
    if (!campaign.isNew && !["draft", "scheduled"].includes(campaign.status)) return bad(res, "This one has already started");
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) return bad(res, "Give the campaign a name", { name: "Give the campaign a name" });
    if (name.length > 80) return bad(res, "80 letters at most", { name: "80 letters at most" });
    if (!["draft", "now", "later"].includes(body.when)) return bad(res, "Choose when to send it");

    const values = { name, audience: await readAudience(body.audience), sendAt: null };
    const draft = body.when === "draft";
    if (body.templateId) {
      account = await WhatsAppAccount.mainAccount();
      if (!account?.ready || account.lost) return bad(res, "Connect your WhatsApp number first");
      const template = await findTemplate(account, body.templateId);
      if (!template) return bad(res, "Choose a template", { templateId: "This template is no longer there" });
      const t = view(template);
      if (t.cannotSendAlone) return bad(res, t.cannotSendAlone, { templateId: t.cannotSendAlone });
      const { fills, fields } = readFills(body.fills, t);
      if (fields && !draft) return bad(res, Object.values(fields)[0], fields);
      values.template = { id: t.id, name: t.name, category: t.category, language: t.language };
      values.fills = fills.filter((f) => f.from); // a draft keeps what is filled in so far
    } else if (!draft) return bad(res, "Choose a template", { templateId: "Choose a template" });
    else Object.assign(values, { template: {}, fills: [] });

    if (body.when === "later") {
      const at = new Date(body.sendAt || NaN);
      const wrong = Number.isNaN(at.getTime()) || at <= new Date() ? "Choose a time that is still to come" : at - Date.now() > FAR ? "Choose a day in the next 90 days" : isOpen(at) ? "" : "Choose a time from 9 am to 8 pm";
      if (wrong) return bad(res, wrong, { sendAt: wrong });
      values.sendAt = at;
    }
    if (!draft && !(await reach())(values.audience).people.length) return bad(res, "Nobody would get this. Choose other leads.", { audience: "Nobody would get this" });

    values.status = { draft: "draft", now: "sending", later: "scheduled" }[body.when];
    if (body.when === "now") values.sendAt = new Date();
    campaign.set(values);
    if (campaign.isNew) await campaign.save();
    // it can have started while they were changing it
    else if (!(await Campaign.updateOne({ _id: campaign._id, status: { $in: ["draft", "scheduled"] } }, { $set: values })).matchedCount) return bad(res, "This one has already started");
    return (req.params.id ? ok : created)(res, { id: String(campaign._id), waits: body.when === "now" && !isOpen(new Date()) });
  } catch (error) {
    if (error.code === KEY_IS_DEAD) await WhatsAppAccount.updateMany({ wabaId: account?.wabaId }, { $set: { lost: true } }).catch(() => {});
    return error.meta ? bad(res, error.message) : fail(res, "Could not save the campaign", error);
  }
};

// POST /crm/campaigns/:id/stop — a planned one goes back to the drafts, a running one stops where it is
const stopCampaign = async (req, res) => {
  try {
    const campaign = await find(req);
    if (!campaign) return notFound(res, "Campaign");
    const to = { scheduled: { status: "draft", sendAt: null }, sending: { status: "stopped", problem: "", doneAt: new Date() } }[campaign.status];
    const done = to && (await Campaign.updateOne({ _id: campaign._id, status: campaign.status }, { $set: to })).matchedCount;
    return done ? ok(res) : bad(res, "It is not being sent");
  } catch (error) {
    return fail(res, "Could not stop the campaign", error);
  }
};

// POST /crm/campaigns/:id/resume — to those still waiting
const resumeCampaign = async (req, res) => {
  try {
    const campaign = await find(req);
    if (!campaign) return notFound(res, "Campaign");
    if (campaign.status !== "stopped" || (campaign.listed && !(await Person.exists({ campaign: campaign._id, state: "waiting" })))) return bad(res, "Nobody is left to send it to");
    await Campaign.updateOne({ _id: campaign._id, status: "stopped" }, { $set: { status: "sending", problem: "", doneAt: null } });
    return ok(res);
  } catch (error) {
    return fail(res, "Could not start the campaign again", error);
  }
};

// DELETE /crm/campaigns/:id — the messages stay in Messages, and still count for the 2 a week
const deleteCampaign = async (req, res) => {
  try {
    const campaign = await find(req);
    if (!campaign) return notFound(res, "Campaign");
    const { deletedCount } = await Campaign.deleteOne({ _id: campaign._id, status: { $ne: "sending" } });
    if (!deletedCount) return bad(res, "Stop it first");
    await Person.deleteMany({ campaign: campaign._id });
    return ok(res);
  } catch (error) {
    return fail(res, "Could not delete the campaign", error);
  }
};

module.exports = { included, needsPlan, listCampaigns, getCampaign, countPeople, saveCampaign, stopCampaign, resumeCampaign, deleteCampaign };

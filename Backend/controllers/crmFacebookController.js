// The CRM, Facebook leads: a client joins their Facebook Pages through Meta's window, and what
// people fill in on their Facebook and Instagram ads becomes leads by itself.
const mongoose = require("mongoose");
const FacebookLead = require("../models/FacebookLead");
const FacebookPage = require("../models/FacebookPage");
const { adsSource, takeLead, catchUp, keepProblem, listen, look } = require("../services/facebookLeads");
const { getLeadOptions } = require("../services/leadOptions");
const { setup, graph, graphAll, tokenFor, isFromMeta } = require("../services/whatsappCloud");
const { isId, tokenOf } = require("../services/whatsappSend");
const { encrypt } = require("../utils/secretBox");
const { currentCompany, inCompany, acrossCompanies } = require("../utils/tenant");
const { ok, bad, notFound, fail } = require("../utils/respond");

const signupFor = () => {
  const { appId, secret, version } = setup();
  const configId = process.env.META_LEADS_CONFIG_ID || "";
  return appId && secret && configId ? { appId, configId, version } : null;
};

const inBackground = (page) => {
  const company = currentCompany();
  inCompany(company, () => catchUp(page)).catch((error) => console.error("[facebook] could not look for missed leads:", error.message));
};

// GET /crm/facebook
const getPages = async (_req, res) => {
  try {
    // what was missed while something was wrong may be readable now
    await Promise.all((await FacebookPage.find({ lost: false })).map(async (page) => (await look(page)) && page.problem && inBackground(page)));
    const [pages, { products }] = await Promise.all([FacebookPage.find().sort({ name: 1 }).lean(), getLeadOptions()]);
    const list = await Promise.all(
      pages.map(async (p) => {
        const of = { page: p._id, lead: { $ne: null } };
        const [leads, last] = await Promise.all([FacebookLead.countDocuments(of), FacebookLead.findOne(of).sort({ takenAt: -1 }).select("takenAt").lean()]);
        return { id: String(p._id), name: p.name, service: p.service, problem: p.problem, lost: p.lost, endsAt: p.tokenEndsAt, connectedAt: p.createdAt, connectedBy: p.connectedBy, leads, lastLeadAt: last?.takenAt || null };
      }),
    );
    return ok(res, { signup: signupFor(), pages: list, products: products.filter((p) => !p.archived).map(({ value, label }) => ({ value, label })) });
  } catch (error) {
    return fail(res, "Failed to load the Facebook Pages", error);
  }
};

// POST /crm/facebook/connect { code } — every Page ticked in Meta's window. Again for one that is
// here already: a new key for it, and the leads it missed
const connect = async (req, res) => {
  try {
    if (!signupFor()) return bad(res, "Facebook leads are not switched on yet. Please contact BuzingBee.");
    const { code } = req.body || {};
    if (typeof code !== "string" || !code || code.length > 2000) return bad(res, "Meta's window was not finished. Please try again.");
    const { token, endsAt } = await tokenFor(code);
    const found = (await graphAll("me/accounts", { token, params: { fields: "id,name,access_token" } })).filter((p) => isId(p.id) && p.access_token);
    if (!found.length) return bad(res, "No Page was chosen. Open Meta's window again and tick your Facebook Page.");

    const company = currentCompany();
    const source = await adsSource();
    const added = [];
    const taken = [];
    for (const p of found) {
      if (await acrossCompanies(() => FacebookPage.findOne({ pageId: p.id, company: { $ne: company } }).select("_id").lean())) {
        taken.push(p.name);
        continue;
      }
      const page = (await FacebookPage.findOne({ pageId: p.id })) || new FacebookPage({ pageId: p.id, seenTo: new Date() });
      Object.assign(page, { name: p.name || "", tokenEncrypted: encrypt(p.access_token), tokenEndsAt: endsAt, source, lost: false, problem: "", connectedBy: req.admin.username });
      await page.save();
      try {
        await listen(page);
        inBackground(page);
        added.push(p.name);
      } catch (error) {
        if (!error.meta) throw error;
        await keepProblem(page, error); // shown beside the Page
      }
    }
    if (taken.length === found.length) return bad(res, `${taken.join(", ")} is already connected to another CRM. Disconnect it there first.`);
    return ok(res, { added, taken });
  } catch (error) {
    if (error.code === 11000) return bad(res, "This Page is already connected. Refresh the page.");
    return error.meta ? bad(res, error.message) : fail(res, "Could not connect Facebook", error);
  }
};

const pageOf = (req) => (mongoose.isValidObjectId(req.params.id) ? FacebookPage.findById(req.params.id) : null);

// PUT /crm/facebook/:id { service } — the product its leads want, which also decides whose they are
const editPage = async (req, res) => {
  try {
    const page = await pageOf(req);
    if (!page) return notFound(res, "Page");
    const service = String(req.body?.service || "");
    if (service && !(await getLeadOptions()).products.some((p) => p.value === service && !p.archived)) return bad(res, "Choose a product from the list");
    await FacebookPage.updateOne({ _id: page._id }, { $set: { service } });
    return ok(res);
  } catch (error) {
    return fail(res, "Could not save the Page", error);
  }
};

// DELETE /crm/facebook/:id — its leads stay
const disconnect = async (req, res) => {
  try {
    const page = await pageOf(req);
    if (!page) return notFound(res, "Page");
    await graph(`${page.pageId}/subscribed_apps`, { method: "DELETE", token: tokenOf(page) }).catch((error) => console.warn("[facebook] could not unsubscribe a Page:", error.message));
    await FacebookPage.deleteOne({ _id: page._id });
    return ok(res);
  } catch (error) {
    return fail(res, "Could not disconnect the Page", error);
  }
};

// POST /hooks/facebook — answered after saving: Meta tells again what got no 200
const takeHook = async (req, res) => {
  if (!isFromMeta(req.rawBody, req.get("x-hub-signature-256"))) return res.sendStatus(401);
  try {
    // Meta's ids can be too long for a JavaScript number: read them as text
    const body = JSON.parse(req.rawBody.toString("utf8").replace(/("(?:id|leadgen_id|page_id)"\s*:\s*)(\d+)/g, '$1"$2"'));
    for (const entry of body.entry || []) {
      for (const { field, value = {} } of entry.changes || []) {
        if (field !== "leadgen") continue;
        const pageId = String(value.page_id || entry.id);
        const page = await acrossCompanies(() => FacebookPage.findOne({ pageId }));
        if (page) await inCompany(page.company, () => takeLead(page, String(value.leadgen_id || "")));
      }
    }
    return res.sendStatus(200);
  } catch (error) {
    console.error("[facebook] lead not saved, Meta will send it again:", error.message);
    return res.sendStatus(500);
  }
};

module.exports = { getPages, connect, editPage, disconnect, takeHook };

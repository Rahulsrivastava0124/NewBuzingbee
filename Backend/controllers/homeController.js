// GET /analytics/home?website= — the numbers on the admin panel's first page. Each part is
// there only for people who may open the page it comes from.
const Admin = require("../models/Admin");
const Analytics = require("../models/Analytics");
const Blog = require("../models/Blog");
const Enquiry = require("../models/Enquiry");
const Expense = require("../models/Expense");
const Invoice = require("../models/Invoice");
const Lead = require("../models/Lead");
const Leave = require("../models/Leave");
const Settings = require("../models/Settings");
const { getLeadOptions } = require("../services/leadOptions");
const { invoiceScope } = require("../utils/billingScope");
const { IST_TZ, dayRange } = require("../utils/days");
const { ok, bad, forbidden, fail } = require("../utils/respond");
const { resolveSite, siteFilter } = require("../utils/site");
const { companyKey } = require("../utils/tenant");

// What the dashboard is made of, in the order it starts with
const WIDGETS = [
  "leads", "enquiries", "blogs", "traffic", // the small cards
  "finance", "trafficTrend", "services", "funnel", "crmFunnel", "waiting", "newest", "telecallers", "beeLeads", // beeLeads: the CRM's clients, by the name saved layouts have
];

// Widgets added once people had arranged their own: these show there too, after the one named
// here, until they are taken out. A saved layout notes that as "-crmFunnel".
const LATER = { crmFunnel: "funnel" };
const readLayout = (saved) => {
  if (!saved) return null;
  const list = saved.filter((w) => !w.startsWith("-"));
  for (const [widget, after] of Object.entries(LATER)) {
    if (!saved.includes(widget) && !saved.includes(`-${widget}`)) list.splice(list.indexOf(after) + 1 || list.length, 0, widget);
  }
  return list;
};
const noteLayout = (list) => [...list, ...Object.keys(LATER).filter((w) => !list.includes(w)).map((w) => `-${w}`)];

const perDay = (Model, field, match) =>
  Model.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${field}`, timezone: IST_TZ } }, n: { $sum: 1 } } }]);
const sum = (rows) => rows.reduce((s, r) => s + r.n, 0);
const on = (rows, day) => rows.find((r) => r._id === day)?.n || 0;

// How many there are, how many there were a week ago, and how many came on each day since
const grown = async (Model, match, range) => {
  const [total, added] = await Promise.all([
    Model.countDocuments(match),
    perDay(Model, "createdAt", { $and: [match, { createdAt: { $gte: range.from } }] }),
  ]);
  return { total, before: total - sum(added), trend: range.keys.map((day) => on(added, day)) };
};

// Pages opened this week, against the same stretch of the week before
const traffic = async (website, range) => {
  const [days, before] = await Promise.all([
    perDay(Analytics, "eventDate", { website, eventDate: { $gte: range.from } }),
    Analytics.countDocuments({ website, eventDate: { $gte: range.before.from, $lte: range.before.to } }),
  ]);
  return { total: sum(days), before, trend: range.keys.map((day) => on(days, day)) };
};

// What leads ask for most. A deal for two services counts half its value under each, so the
// column adds up to what was won.
const topServices = async (from) => {
  const [rows, { products }] = await Promise.all([
    Lead.aggregate([
      { $match: { "services.0": { $exists: true } } },
      { $project: { services: 1, recent: { $gte: ["$createdAt", from] }, won: { $cond: [{ $eq: ["$dealStatus", "won"] }, { $divide: [{ $ifNull: ["$proposalValue", 0] }, { $size: "$services" }] }, 0] } } },
      { $unwind: "$services" },
      { $group: { _id: "$services", leads: { $sum: 1 }, added: { $sum: { $cond: ["$recent", 1, 0] } }, revenue: { $sum: "$won" } } },
      { $sort: { leads: -1, _id: 1 } },
      { $limit: 4 },
    ]),
    getLeadOptions(),
  ]);
  return rows.map((r) => ({
    value: r._id,
    label: products.find((p) => p.value === r._id)?.label || r._id,
    leads: r.leads,
    before: r.leads - r.added,
    revenue: Math.round(r.revenue),
  }));
};

// Of the people who came: how many looked further, wrote to us, and turned out to be worth it
const funnel = async (website, from) => {
  const [[seen], enquiries] = await Promise.all([
    Analytics.aggregate([
      { $match: { website, eventDate: { $gte: from } } },
      { $group: { _id: "$ipAddress", pages: { $addToSet: "$page" } } },
      { $group: { _id: null, visitors: { $sum: 1 }, further: { $sum: { $cond: [{ $gt: [{ $size: "$pages" }, 1] }, 1, 0] } } } },
    ]),
    Enquiry.distinct("_id", { $and: [siteFilter(website), { createdAt: { $gte: from } }] }),
  ]);
  const qualified = await Lead.countDocuments({ enquiry: { $in: enquiries }, $or: [{ qualifiedAt: { $ne: null } }, { dealStatus: "won" }] });
  return [
    { label: "Website visitors", n: seen?.visitors || 0 },
    { label: "Opened a second page", n: seen?.further || 0 },
    { label: "Enquiries", n: enquiries.length },
    { label: "Qualified leads", n: qualified },
  ];
};

// What waits for this person, most pressing first: [{ key, n }], without what is at zero
const waiting = async (req, site, today) => {
  const { admin } = req;
  const may = (permission) => Admin.can(admin, permission);
  const found = await Promise.all(
    Object.entries({
      overdue:
        // Finance is BuzingBee's own books, so not on another website's dashboard
        may("invoices.read") &&
        site === "buzingbee" &&
        Invoice.countDocuments({
          ...(await invoiceScope(req)),
          status: { $nin: ["draft", "cancelled"] },
          $expr: { $gt: ["$total", "$amountPaid"] },
          dueDate: { $lt: new Date() },
        }),
      // as the menu counts them: of every website for those who have the CRM
      enquiries: may("enquiries.read") && Enquiry.countDocuments({ $and: [may("leads.read") ? {} : siteFilter(site), { status: "new", service: { $ne: "support" } }] }),
      support: may("enquiries.read") && Enquiry.countDocuments({ $and: [siteFilter(site), { status: "new", service: "support" }] }),
      followUps: may("leads.read") && Lead.countDocuments({ ...Lead.visibleTo(admin), nextFollowUpAt: { $ne: null, $lt: today } }),
      expenses: admin.role === "super" && Expense.countDocuments({ status: "pending" }),
      leaves: may("leaves.update") && Leave.countDocuments({ status: "pending" }),
      drafts: may("blogs.read") && Blog.countDocuments({ $and: [siteFilter(site), { status: { $in: ["draft", "review"] } }] }),
    }).map(async ([key, n]) => ({ key, n: (await n) || 0 })),
  );
  return found.filter((w) => w.n);
};

const newestLeads = (admin) =>
  Lead.find(Lead.visibleTo(admin)).select("businessName contactPerson source stage createdAt").sort({ createdAt: -1 }).limit(5).lean();

const getHome = async (req, res) => {
  try {
    const site = resolveSite(req.query.website);
    const [week, month] = [dayRange(7), dayRange(30)];
    const may = (permission) => Admin.can(req.admin, permission);
    const [leads, enquiries, blogs, visits, services, steps, todo, newest, me, settings] = await Promise.all([
      may("leads.read") && grown(Lead, {}, week),
      may("enquiries.read") && grown(Enquiry, siteFilter(site), week),
      may("blogs.read") && grown(Blog, siteFilter(site), week),
      may("traffic.read") && traffic(site, week),
      may("leads.read") && topServices(month.from),
      may("traffic.read") && may("enquiries.read") && funnel(site, month.from),
      waiting(req, site, week.today),
      may("leads.read") && newestLeads(req.admin),
      Admin.findById(req.admin.id).select("dashboard").lean(),
      Settings.findOne({ key: companyKey("main") }).select("dashboard").lean(),
    ]);
    return ok(res, {
      leads, enquiries, blogs, traffic: visits, services, funnel: steps, waiting: todo, newest,
      widgets: { mine: readLayout(me?.dashboard), standard: readLayout(settings?.dashboard) || WIDGETS },
    });
  } catch (error) {
    return fail(res, "Failed to load the dashboard", error);
  }
};

// PUT /analytics/home/widgets { widgets, everyone? } — which widgets this person's dashboard
// has, in order; null goes back to the default. everyone (super admin): make it the default.
const saveWidgets = async (req, res) => {
  try {
    const { widgets, everyone } = req.body || {};
    const known = Array.isArray(widgets) && widgets.every((w) => WIDGETS.includes(w));
    if (!known && (widgets !== null || everyone)) return bad(res, "Choose from the widgets of the dashboard");
    if (everyone && req.admin.role !== "super") return forbidden(res, "Only the super admin can change the default");
    const list = known && noteLayout([...new Set(widgets)]);
    if (everyone) await Settings.updateOne({ key: companyKey("main") }, { $set: { dashboard: list } }, { upsert: true });
    // whoever sets the default follows it too
    await Admin.updateOne({ _id: req.admin.id }, list && !everyone ? { $set: { dashboard: list } } : { $unset: { dashboard: 1 } });
    return ok(res, {});
  } catch (error) {
    return fail(res, "Failed to save the dashboard", error);
  }
};

module.exports = { getHome, saveWidgets };

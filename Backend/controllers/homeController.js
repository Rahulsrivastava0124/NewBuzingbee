// GET /analytics/home?website= — the numbers on the admin panel's first page. Each part is
// there only for people who may open the page it comes from.
const Admin = require("../models/Admin");
const Analytics = require("../models/Analytics");
const Blog = require("../models/Blog");
const Enquiry = require("../models/Enquiry");
const Expense = require("../models/Expense");
const Invoice = require("../models/Invoice");
const { layouts } = require("../services/dashboardLayout");
const { invoiceScope } = require("../utils/billingScope");
const { IST_TZ, dayRange } = require("../utils/days");
const { ok, fail } = require("../utils/respond");
const { resolveSite, siteFilter } = require("../utils/site");

// What the dashboard is made of, in the order it starts with
const { layoutOf, saveWidgets } = layouts({
  widgets: [
    "enquiries", "blogs", "traffic", // the small cards
    "finance", "trafficTrend", "waiting", "beeLeads", // beeLeads: the CRM's clients, by the name saved layouts have
  ],
  isBoss: (admin) => admin.role === "super",
  notBoss: "Only the super admin can change the default",
});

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

// What waits for this person, most pressing first: [{ key, n }], without what is at zero
const waiting = async (req, site) => {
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
      enquiries: may("enquiries.read") && Enquiry.countDocuments({ $and: [siteFilter(site), { status: "new", service: { $ne: "support" } }] }),
      support: may("enquiries.read") && Enquiry.countDocuments({ $and: [siteFilter(site), { status: "new", service: "support" }] }),
      expenses: admin.role === "super" && Expense.countDocuments({ status: "pending" }),
      drafts: may("blogs.read") && Blog.countDocuments({ $and: [siteFilter(site), { status: { $in: ["draft", "review"] } }] }),
    }).map(async ([key, n]) => ({ key, n: (await n) || 0 })),
  );
  return found.filter((w) => w.n);
};

const getHome = async (req, res) => {
  try {
    const site = resolveSite(req.query.website);
    const week = dayRange(7);
    const may = (permission) => Admin.can(req.admin, permission);
    const [enquiries, blogs, visits, todo, widgets] = await Promise.all([
      may("enquiries.read") && grown(Enquiry, siteFilter(site), week),
      may("blogs.read") && grown(Blog, siteFilter(site), week),
      may("traffic.read") && traffic(site, week),
      waiting(req, site),
      layoutOf(req.admin),
    ]);
    return ok(res, {
      enquiries, blogs, traffic: visits, waiting: todo, widgets,
    });
  } catch (error) {
    return fail(res, "Failed to load the dashboard", error);
  }
};

module.exports = { getHome, saveWidgets };

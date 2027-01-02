// A first page its people arrange: BuzingBee's panel (homeController) and the CRM (crmAnalyticsController).
// Each has its own list of widgets; what a person or the company's default has is their keys, in order.
const Admin = require("../models/Admin");
const Settings = require("../models/Settings");
const { ok, bad, forbidden, fail } = require("../utils/respond");
const { companyKey } = require("../utils/tenant");

const keyOf = (w) => w.split(":")[0];

// sizes: a widget may carry one, "stages:l" (small, medium, large); without it, its usual
const layouts = ({ widgets: all, standard = all, sizes, isBoss, notBoss }) => {
  const isOne = (w) => typeof w === "string" && all.includes(sizes ? w.replace(/:[sml]$/, "") : w);
  // A saved layout may still name widgets that are gone
  const known = (saved) => saved?.filter(isOne) || null;

  const layoutOf = async (admin) => {
    const [me, settings] = await Promise.all([
      Admin.findById(admin.id).select("dashboard").lean(),
      Settings.findOne({ key: companyKey("main") }).select("dashboard").lean(),
    ]);
    return { mine: known(me?.dashboard), standard: known(settings?.dashboard) || standard };
  };

  // PUT { widgets, everyone? } — which widgets this person's dashboard has, in order; null goes
  // back to the default. everyone (the boss): make it the default.
  const saveWidgets = async (req, res) => {
    try {
      const { widgets, everyone } = req.body || {};
      const fine = Array.isArray(widgets) && widgets.every(isOne);
      if (!fine && (widgets !== null || everyone)) return bad(res, "Choose from the widgets of the dashboard");
      if (everyone && !isBoss(req.admin)) return forbidden(res, notBoss);
      const list = fine && widgets.filter((w, i) => widgets.findIndex((x) => keyOf(x) === keyOf(w)) === i);
      if (everyone) await Settings.updateOne({ key: companyKey("main") }, { $set: { dashboard: list } }, { upsert: true });
      // whoever sets the default follows it too
      await Admin.updateOne({ _id: req.admin.id }, list && !everyone ? { $set: { dashboard: list } } : { $unset: { dashboard: 1 } });
      return ok(res, {});
    } catch (error) {
      return fail(res, "Failed to save the dashboard", error);
    }
  };
  return { layoutOf, saveWidgets };
};

module.exports = { layouts };

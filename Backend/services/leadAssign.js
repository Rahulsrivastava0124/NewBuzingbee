// Gives new leads to people by what they ask for: each product can have its people (CRM settings →
// Products). Of the people on a lead's services, whoever was given a lead longest ago gets it, so
// they take turns. A lead whose services have nobody is not given to anyone here.
const Admin = require("../models/Admin");
const Lead = require("../models/Lead");

// Who of these can be given leads. As text: they are kept in the product list
const takers = async (ids) => {
  if (!ids.length) return [];
  const people = await Admin.find({ _id: { $in: ids } }).select(Admin.CRM_FIELDS).populate(Admin.ROLE_FIELDS).lean();
  return people.filter(Admin.canTakeLeads).map((p) => String(p._id));
};

// products: from getLeadOptions. Gives back (services) => a person's id, or null; use one for many
// leads at once, it remembers whose turn is next
const leadGiver = async (products) => {
  const people = await takers([...new Set(products.flatMap((p) => p.people))]);
  const lastGiven = new Map(
    await Promise.all(
      people.map(async (id) => [id, (await Lead.findOne({ owner: id }).sort({ assignedAt: -1 }).select("assignedAt").lean())?.assignedAt?.getTime() || 0]),
    ),
  );
  let now = Date.now();
  return (services) => {
    const wanted = products.filter((p) => Array.isArray(services) && services.includes(p.value)).flatMap((p) => p.people);
    const on = [...new Set(wanted)].filter((id) => lastGiven.has(id));
    if (!on.length) return null;
    const next = on.reduce((a, b) => (lastGiven.get(b) < lastGiven.get(a) ? b : a));
    lastGiven.set(next, (now += 1));
    return next;
  };
};

module.exports = { leadGiver, takers };

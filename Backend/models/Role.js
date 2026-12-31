const mongoose = require("mongoose");
const { companyScoped, sharedModel } = require("../utils/tenant");
const { CLIENT, clean, fromSwitches } = require("../utils/permissions");

// What a company's office people may do. Each company has its own roles and can make
// more; the owner needs none (everything), telecallers have none (permissions.js TELECALLER).
const SWITCHES = ["allLeads", "hr", "devices", "crmSettings", "users"]; // of a role not saved since permissions

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    portal: { type: String, enum: ["admin", "team"], default: "team" }, // the role its people get; BuzingBee's own sign in at admin. or team. by it, the CRM has one address
    permissions: { type: [String], default: undefined }, // utils/permissions.js
    access: Object.fromEntries(SWITCHES.map((f) => [f, { type: Boolean, default: false }])),
  },
  { timestamps: true },
);
roleSchema.plugin(companyScoped);
roleSchema.index({ company: 1, name: 1 }, { unique: true });

module.exports = sharedModel("Role", roleSchema);
// What the people on this role may do
module.exports.permissionsOf = (role) => role.permissions ?? fromSwitches({ ...role.access, crm: true, client: true });
const list = (...keys) => clean(keys, "client");
// Every company starts with these
module.exports.STARTERS = [
  { name: "Admin", portal: "admin", permissions: CLIENT },
  {
    name: "Manager",
    portal: "team",
    permissions: list(
      "leads.create", "leads.update", "everyone.read", "assign.update", "calls.read", "reports.read",
      "telecallers.read", "leaves.create", "leaves.update", "devices.read",
    ),
  },
  { name: "HR", portal: "team", permissions: CLIENT.filter((k) => /^(telecallers|leaves|salary|papers)\./.test(k)) },
  { name: "Sales", portal: "team", permissions: list("leads.create", "leads.update", "reports.read") },
];

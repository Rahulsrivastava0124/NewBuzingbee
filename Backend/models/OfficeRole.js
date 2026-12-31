const mongoose = require("mongoose");
const { sharedModel } = require("../utils/tenant");
const { OFFICE, clean } = require("../utils/permissions");

// Roles of BuzingBee's own panel (super. / admin. / team.buzingbee.com). A client's
// company's roles are in Role: those people have the CRM and nothing else.
const officeRoleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40, unique: true },
    portal: { type: String, enum: ["admin", "team"], default: "team" }, // where they sign in
    permissions: { type: [String], default: [] }, // utils/permissions.js
  },
  { timestamps: true },
);

module.exports = sharedModel("OfficeRole", officeRoleSchema);
// "blogs:cru" -> blogs.create, blogs.read, blogs.update
const list = (text) =>
  clean(
    text.split(" ").flatMap((part) => {
      const [row, letters] = part.split(":");
      return [...letters].map((c) => `${row}.${{ c: "create", r: "read", u: "update", d: "delete" }[c]}`);
    }),
    "office",
  );
// What the Roles page starts with; the super admin changes them as they like
module.exports.STARTERS = [
  { name: "Admin", portal: "admin", permissions: OFFICE },
  { name: "Manager", portal: "team", permissions: list("enquiries:ru traffic:r") },
  { name: "Accounts", portal: "team", permissions: list("companyClients:cru invoices:cru payments:c expenses:cru wallet:r") },
  { name: "Content writer", portal: "team", permissions: list("blogs:cru caseStudies:cru traffic:r") },
];

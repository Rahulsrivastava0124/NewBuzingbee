import { downloadCsv } from "../../services/csv";
import { BUDGET_TYPES, INTEREST_LEVELS, TEMPERATURES } from "./labels";

// Export columns. The same names are read back by the import (POST /leads/import),
// so an exported file can be edited and imported again.
const ymd = (d) => (d ? new Date(d).toLocaleDateString("en-CA") : ""); // YYYY-MM-DD, local
const COLUMNS = [
  ["Lead ID", (l) => l.leadId],
  ["Business name", (l) => l.businessName],
  ["Contact person", (l) => l.contactPerson],
  ["Phone", (l) => l.phone],
  ["Email", (l) => l.email],
  ["Source", (l, o) => o.sources[l.source] || l.source],
  ["Industry", (l) => l.industry],
  // product names (matched back by name on import)
  ["Services", (l, o) => (l.services || []).map((v) => o.products[v] || v).join("; ")],
  ["Owner", (l) => l.owner?.username || ""],
  ["Second person", (l) => l.partner?.username || ""],
  ["Temperature", (l) => TEMPERATURES[l.temperature] || l.temperature],
  ["Disqualify reason", (l) => l.disqualifyReason],
  ["Stage", (l, o) => o.stages[l.stage] || l.stage],
  ["Lost reason", (l, o) => (l.lostReason ? o.lostReasons[l.lostReason] || l.lostReason : "")],
  ["Deal", (l) => l.dealStatus],
  ["Budget type", (l) => BUDGET_TYPES[l.budget?.type] || ""],
  ["Budget", (l) => l.budget?.amount ?? ""],
  ["Proposal value", (l) => l.proposalValue ?? ""],
  ["Next follow-up", (l) => ymd(l.nextFollowUpAt)],
  ["Next action", (l) => l.nextAction],
  ["Current marketing", (l) => l.currentMarketing],
  ["Main problem", (l) => l.mainProblem],
  ["Decision maker", (l) => l.decisionMaker],
  ["Interest", (l) => INTEREST_LEVELS[l.interest] || ""],
  ["Do not contact", (l) => (l.doNotContact ? "Yes" : "No")],
  ["Created", (l) => ymd(l.createdAt)],
];

// options: the lists from useLeadOptions(), for names; custom lead fields become
// extra columns named after the field, which the import reads back
export const exportLeads = (leads, options) => {
  const columns = [
    ...COLUMNS,
    ...options.lists.fields.map((f) => [f.label, (l) => (f.type === "date" ? ymd(l.custom?.[f.value]) : l.custom?.[f.value])]),
  ];
  downloadCsv(`leads-${ymd(new Date())}.csv`, [columns.map(([h]) => h), ...leads.map((l) => columns.map(([, get]) => get(l, options) ?? ""))]);
};

export const downloadTemplate = () =>
  downloadCsv("leads-import-template.csv", [
    ["Business name", "Contact person", "Phone", "Email", "Source", "Industry", "Services", "Temperature", "Stage", "Next follow-up", "Notes"],
    ["Sharma Sweets", "Amit Sharma", "+91 98765 43210", "amit@example.com", "Referral", "Food", "SEO; Social Media", "Warm", "New", "", "Met at expo"],
  ]);

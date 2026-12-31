import { downloadCsv } from "../../services/csv";
import { BUDGET_TYPES, INTEREST_LEVELS, TEMPERATURES } from "./labels";

// Export columns. The same names are read back by the import (POST /leads/import),
// so an exported file can be edited and imported again. The third is the built-in field it is.
const ymd = (d) => (d ? new Date(d).toLocaleDateString("en-CA") : ""); // YYYY-MM-DD, local
const COLUMNS = [
  ["Lead ID", (l) => l.leadId],
  ["Business name", (l) => l.businessName, "businessName"],
  ["Contact person", (l) => l.contactPerson, "contactPerson"],
  ["Phone", (l) => l.phone, "phone"],
  ["Email", (l) => l.email, "email"],
  ["Source", (l, o) => o.sources[l.source] || l.source, "source"],
  ["Industry", (l) => l.industry, "industry"],
  // product names (matched back by name on import)
  ["Services", (l, o) => (l.services || []).map((v) => o.products[v] || v).join("; "), "services"],
  ["Owner", (l) => l.owner?.username || ""],
  ["Second person", (l) => l.partner?.username || ""],
  ["Temperature", (l) => TEMPERATURES[l.temperature] || l.temperature, "temperature"],
  ["Disqualify reason", (l) => l.disqualifyReason],
  ["Stage", (l, o) => o.stages[l.stage] || l.stage, "stage"],
  ["Lost reason", (l, o) => (l.lostReason ? o.lostReasons[l.lostReason] || l.lostReason : "")],
  ["Deal", (l) => l.dealStatus],
  ["Budget type", (l) => BUDGET_TYPES[l.budget?.type] || ""],
  ["Budget", (l) => l.budget?.amount ?? "", "budget"],
  ["Proposal value", (l) => l.proposalValue ?? "", "proposalValue"],
  ["Next follow-up", (l) => ymd(l.nextFollowUpAt), "nextFollowUpAt"],
  ["Next action", (l) => l.nextAction, "nextAction"],
  ["Current marketing", (l) => l.currentMarketing, "currentMarketing"],
  ["Main problem", (l) => l.mainProblem, "mainProblem"],
  ["Decision maker", (l) => l.decisionMaker, "decisionMaker"],
  ["Interest", (l) => INTEREST_LEVELS[l.interest] || "", "interest"],
  ["Do not contact", (l) => (l.doNotContact ? "Yes" : "No")],
  ["Created", (l) => ymd(l.createdAt)],
];

// options: the lists from useLeadOptions(), for names; custom lead fields become
// extra columns named after the field, which the import reads back
export const exportLeads = (leads, options) => {
  const columns = [
    // under the company's own names, without the fields it took away
    ...COLUMNS.filter(([, , key]) => !key || !options.builtin(key).removed).map(([header, get, key]) => [key ? options.builtin(key).label : header, get]),
    ...options.lists.fields.map((f) => [f.label, (l) => (f.type === "date" ? ymd(l.custom?.[f.value]) : l.custom?.[f.value])]),
  ];
  downloadCsv(`leads-${ymd(new Date())}.csv`, [columns.map(([h]) => h), ...leads.map((l) => columns.map(([, get]) => get(l, options) ?? ""))]);
};

const EXAMPLE = { businessName: "Sharma Sweets", contactPerson: "Amit Sharma", phone: "+91 98765 43210", email: "amit@example.com", source: "Referral", industry: "Food", services: "SEO; Social Media", temperature: "Warm", stage: "New", nextFollowUpAt: "" };
export const downloadTemplate = ({ builtin }) => {
  const keys = Object.keys(EXAMPLE).filter((k) => !builtin(k).removed);
  downloadCsv("leads-import-template.csv", [
    [...keys.map((k) => builtin(k).label), "Notes"],
    [...keys.map((k) => EXAMPLE[k]), "Met at expo"],
  ]);
};

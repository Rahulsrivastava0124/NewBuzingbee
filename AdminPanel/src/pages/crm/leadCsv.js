import { downloadCsv } from "../../services/csv";
import { BUDGET_TYPES, INTEREST_LEVELS, STAGES, TEMPERATURES } from "./labels";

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
  // service keys (seo; ppc), which import back exactly
  ["Services", (l) => (l.services || []).join("; ")],
  ["Owner", (l) => l.owner?.username || ""],
  ["Temperature", (l) => TEMPERATURES[l.temperature] || l.temperature],
  ["Disqualify reason", (l) => l.disqualifyReason],
  ["Stage", (l) => STAGES[l.stage] || l.stage],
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

// options: the master lists from useLeadOptions(), for source and lost-reason names
export const exportLeads = (leads, options) =>
  downloadCsv(`leads-${ymd(new Date())}.csv`, [COLUMNS.map(([h]) => h), ...leads.map((l) => COLUMNS.map(([, get]) => get(l, options) ?? ""))]);

export const downloadTemplate = () =>
  downloadCsv("leads-import-template.csv", [
    ["Business name", "Contact person", "Phone", "Email", "Source", "Industry", "Services", "Temperature", "Stage", "Next follow-up", "Notes"],
    ["Sharma Sweets", "Amit Sharma", "+91 98765 43210", "amit@example.com", "Referral", "Food", "seo; social-media", "Warm", "New", "", "Met at expo"],
  ]);

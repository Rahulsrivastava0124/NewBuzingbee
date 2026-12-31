import { dateToApi, toInputDate } from "../../utils/format";
import { toInputDateTime } from "./labels";

// A lead as the forms hold it (dates and amounts as text)
export const toForm = (l = {}) => ({
  businessName: l.businessName || "",
  contactPerson: l.contactPerson || "",
  phone: l.phone || "",
  email: l.email || "",
  source: l.source || "",
  industry: l.industry || "",
  services: l.services || [],
  owner: l.owner?._id || l.owner || "",
  temperature: l.temperature || "cold",
  disqualifyReason: l.disqualifyReason || "",
  stage: l.stage || "new",
  lostReason: l.lostReason || "",
  budgetType: l.budget?.type || "unknown",
  budgetAmount: l.budget?.amount ?? "",
  proposalValue: l.proposalValue ?? "",
  lastContactAt: l.lastContactAt ? toInputDate(l.lastContactAt) : "",
  nextFollowUpAt: l.nextFollowUpAt ? toInputDate(l.nextFollowUpAt) : "",
  meetingAt: toInputDateTime(l.meetingAt),
  nextAction: l.nextAction || "",
  currentMarketing: l.currentMarketing || "",
  mainProblem: l.mainProblem || "",
  decisionMaker: l.decisionMaker || "",
  interest: l.interest || "",
  offers: l.offers?.yes ? l.offers.how : "",
  doNotContact: Boolean(l.doNotContact),
  enquiry: l.enquiry || undefined,
  custom: { ...(l.custom || {}) },
});

// ... and back as the server takes it. fields: the company's own
export const toLead = ({ budgetType, budgetAmount, custom, offers, ...rest }, fields) => ({
  ...rest,
  offers: { yes: Boolean(offers), how: offers },
  custom: Object.fromEntries(fields.map((f) => [f.value, f.type === "date" && custom[f.value] ? dateToApi(custom[f.value]) : (custom[f.value] ?? "")])),
  budget: { type: budgetType === "unknown" && budgetAmount !== "" ? "estimated" : budgetType, amount: budgetAmount },
  lastContactAt: dateToApi(rest.lastContactAt) || null,
  nextFollowUpAt: dateToApi(rest.nextFollowUpAt) || null,
  meetingAt: rest.meetingAt ? new Date(rest.meetingAt).toISOString() : null,
});

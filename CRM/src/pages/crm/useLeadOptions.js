import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { isTelecaller, leadAPI } from "../../services/api";
import { callerStages, stageColor } from "./pipelineStages";

// The admin-managed CRM lists (Settings → CRM), loaded once per page load and shared;
// every component using the hook updates when the lists are saved. Returns
// { value: label } maps for sources, industries, lostReasons, stages and products,
// plus `lists`: the raw ordered arrays with their extras (stage milestones, call
// outcome groups and colours, archived flags, custom field types).
// A telecaller gets six stages of their own (callerStages): compare a lead's stage with the
// list through `stageOf`. `words`: how closing a deal is said to them.
// `builtin(key)`: a field every lead comes with, as the company has it (its name, if it must be
// filled in). `shows(key, value)`: not one they removed, and a hidden one only where it has a value.
// `byService`: new leads go to the people of their service (Settings → Products).

// Shown until the lists load (and if they cannot load): the built-in options
const opt = (pairs, extra = {}) => pairs.map(([value, label]) => ({ value, label, ...extra }));
const DEFAULT_LISTS = {
  sources: opt([
    ["hunter-x", "Hunter X"],
    ["website", "Website"],
    ["referral", "Referral"],
    ["other", "Other"],
  ]),
  industries: [],
  stages: [
    ...opt([
      ["new", "New"],
      ["contacted", "Contacted"],
    ]),
    { value: "qualified", label: "Qualified", milestone: "qualified" },
    { value: "meeting-booked", label: "Meeting booked", milestone: "meeting" },
    { value: "proposal-sent", label: "Proposal sent", milestone: "proposal" },
    ...opt([
      ["negotiation", "Negotiation"],
      ["won", "Won"],
      ["lost", "Lost"],
    ]),
  ],
  lostReasons: opt([
    ["budget", "Budget"],
    ["no-response", "No response"],
    ["competitor", "Competitor"],
    ["other", "Other"],
  ]),
  callOutcomes: [
    { value: "interested", label: "Interested", group: "connected", color: "#10b981", action: "" },
    { value: "callback", label: "Call back later", group: "connected", color: "#3b82f6", action: "follow-up" },
    { value: "not-interested", label: "Not interested", group: "connected", color: "#ef4444", action: "" },
    { value: "meeting", label: "Meeting booked", group: "connected", color: "#8b5cf6", action: "meeting" },
    { value: "no-answer", label: "No answer", group: "not-connected", color: "#f43f5e", action: "" },
    { value: "busy", label: "Busy / cut the call", group: "not-connected", color: "#f97316", action: "" },
  ],
  products: opt(
    [
      ["web-development", "Web Development"],
      ["mobile-app", "Mobile App"],
      ["ai-ml", "AI & ML"],
      ["seo", "SEO"],
      ["social-media", "Social Media"],
      ["ppc", "Google & Meta Ads"],
      ["email-marketing", "Email Marketing"],
      ["branding", "Branding"],
      ["ecommerce", "E-Commerce"],
      ["other", "Other"],
    ],
    { archived: false },
  ),
  fields: [],
  builtins: opt(
    [
      ["businessName", "Business name"],
      ["contactPerson", "Contact person"],
      ["phone", "Phone"],
      ["email", "Email"],
      ["source", "Lead source"],
      ["industry", "Industry"],
      ["services", "Services"],
      ["temperature", "Temperature"],
      ["stage", "Stage"],
      ["interest", "Interest"],
      ["budget", "Budget"],
      ["proposalValue", "Proposal value"],
      ["nextFollowUpAt", "Next follow-up"],
      ["meetingAt", "Meeting"],
      ["nextAction", "Next action"],
      ["currentMarketing", "Current marketing"],
      ["mainProblem", "Main problem"],
      ["decisionMaker", "Decision maker"],
    ],
    { required: false, archived: false, removed: false },
  ),
};
// Is there anything in it? 0 is something, an empty list is not
export const isFilled = (v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length);
// The CRM fills these in itself when nobody does
const FILLED = ["source", "temperature", "stage", "nextFollowUpAt"];
const MAPPED = ["sources", "industries", "stages", "lostReasons", "products"];

const toMaps = (options) => {
  const lists = Object.fromEntries(Object.keys(DEFAULT_LISTS).map((name) => [name, options?.[name] || DEFAULT_LISTS[name]]));
  lists.stages = lists.stages.map((s, i) => ({ ...s, color: stageColor(s.value, i) }));
  const byKey = Object.fromEntries(lists.builtins.map((f) => [f.value, { ...f, required: f.value === "businessName" || (f.required && !FILLED.includes(f.value)) }]));
  const builtin = (key) => byKey[key];
  const maps = {
    ...Object.fromEntries(MAPPED.map((name) => [name, Object.fromEntries(lists[name].map((o) => [o.value, o.label]))])),
    lists,
    builtin,
    byService: lists.products.some((p) => p.people?.length),
    shows: (key, value) => !builtin(key).removed && (!builtin(key).archived || isFilled(value)),
    stageOf: (stage) => stage,
    words: { won: "Closed Won", lose: "Mark lost", why: "Why was it lost?", reason: "Lost reason", done: "Marked as lost" },
  };
  const { list, shown } = callerStages(lists.stages);
  return {
    ...maps,
    caller: {
      ...maps,
      lists: { ...lists, stages: list },
      // on one lead: "New lead"
      stages: { ...Object.fromEntries(Object.entries(shown).map(([stage, as]) => [stage, list.find((s) => s.value === as).label])), new: "New lead" },
      stageOf: (stage) => shown[stage] || stage,
      words: { won: "Converted", lose: "Close lead", why: "Why is it closed?", reason: "Reason", done: "Lead closed" },
    },
  };
};
const DEFAULTS = toMaps(DEFAULT_LISTS);

let current = DEFAULTS;
let loading = null;
const listeners = new Set();

const publish = (maps) => {
  current = maps;
  listeners.forEach((fn) => fn(maps));
};

// Call after saving the lists so open pages show the new options
export const setLeadOptions = (options) => publish(toMaps(options));

export function useLeadOptions() {
  const { admin } = useOutletContext() || {};
  const [maps, setMaps] = useState(current);
  useEffect(() => {
    listeners.add(setMaps);
    if (!loading) {
      loading = leadAPI
        .options()
        .then((res) => publish(toMaps(res.options)))
        .catch(() => {
          loading = null; // try again next time
        });
    }
    return () => listeners.delete(setMaps);
  }, []);
  return admin && isTelecaller(admin) ? maps.caller : maps;
}

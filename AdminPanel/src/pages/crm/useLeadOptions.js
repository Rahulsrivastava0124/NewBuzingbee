import { useEffect, useState } from "react";
import { leadAPI } from "../../services/api";

// The admin-managed CRM lists (Settings → CRM), loaded once per page load and shared;
// every component using the hook updates when the lists are saved. Returns
// { value: label } maps for sources, industries, lostReasons, stages and products,
// plus `lists`: the raw ordered arrays with their extras (stage milestones, call
// outcome groups and colours, archived flags, custom field types).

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
};
const MAPPED = ["sources", "industries", "stages", "lostReasons", "products"];

const toMaps = (options) => {
  const lists = Object.fromEntries(Object.keys(DEFAULT_LISTS).map((name) => [name, options?.[name] || DEFAULT_LISTS[name]]));
  return {
    ...Object.fromEntries(MAPPED.map((name) => [name, Object.fromEntries(lists[name].map((o) => [o.value, o.label]))])),
    lists,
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
  return maps;
}

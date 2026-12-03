import { useEffect, useState } from "react";
import { leadAPI } from "../../services/api";

// The admin-managed master lists for lead dropdowns (Settings → CRM lists), as
// { value: label } maps: { sources, industries, lostReasons }. Loaded once per page
// load and shared; every component using the hook updates when the lists are saved.

// Shown until the lists load (and if they cannot load): the built-in options
const DEFAULTS = {
  sources: { "hunter-x": "Hunter X", website: "Website", referral: "Referral", other: "Other" },
  industries: {},
  lostReasons: { budget: "Budget", "no-response": "No response", competitor: "Competitor", other: "Other" },
};

const toMaps = (options) =>
  Object.fromEntries(
    Object.keys(DEFAULTS).map((name) => [name, Object.fromEntries((options?.[name] || []).map((o) => [o.value, o.label]))]),
  );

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

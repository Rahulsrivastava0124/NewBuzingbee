import { useEffect, useRef } from "react";

// Keeps an open page current, so nobody has to press refresh: `load` runs again on coming
// back to this tab, and every `everyMs` while the tab is in front (when given)
export function useKeepFresh(load, everyMs) {
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  useEffect(() => {
    const run = () => document.visibilityState === "visible" && latest.current();
    document.addEventListener("visibilitychange", run);
    const timer = everyMs && setInterval(run, everyMs);
    return () => {
      document.removeEventListener("visibilitychange", run);
      clearInterval(timer);
    };
  }, [everyMs]);
}

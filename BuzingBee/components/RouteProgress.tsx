"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const GIVE_UP_MS = 30_000; // a page that never arrives must not leave the bar running

/**
 * Page-change loader: a honey bar along the top with the bee flying at its tip. Starts on a
 * click on a link to another page, fills up when that page is on screen.
 * (Not an app/loading.tsx: that streams the page, so missing pages would answer 200, not 404.)
 */
export default function RouteProgress() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a?.href || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin === window.location.origin && url.pathname !== window.location.pathname) setLoading(true);
    };
    // capture: next/link prevents the default before the click reaches the document
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => setLoading(false), [pathname]);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <>
      <span role="status" className="sr-only">
        {loading ? "Loading page" : ""}
      </span>
      <AnimatePresence>
        {loading && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px]"
            initial={{ x: reduce ? "0%" : "-95%" }}
            animate={{ x: reduce ? "0%" : "-12%", transition: { duration: 5, ease: [0.1, 0.8, 0.3, 1] } }}
            exit={{
              x: "0%",
              opacity: 0,
              transition: { x: { duration: 0.3, ease: "easeOut" }, opacity: { delay: 0.3, duration: 0.25 } },
            }}
          >
            <div className="h-full rounded-r-full bg-gradient-to-r from-[#fdb905] to-[#f59e00] shadow-[0_0_12px_rgba(253,185,5,0.7)]" />
            {!reduce && (
              <motion.img
                src="/assets/loader-bee.webp"
                alt=""
                width={40}
                height={40}
                className="absolute right-0 top-[3px] h-10 w-10 max-w-none"
                animate={{ y: [0, 4, 0], rotate: [-5, 5, -5] }}
                transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

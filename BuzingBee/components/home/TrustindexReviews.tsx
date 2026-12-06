"use client";

import { useEffect, useRef } from "react";

/*
 * Trustindex review widget. Trustindex's loader renders the widget in place of its own
 * <script> tag, so the script is appended inside our container (not via next/script).
 * It loads only when the block is about to scroll into view, to keep the third-party
 * script off the page's critical path; min-height reserves space so nothing shifts.
 */
export default function TrustindexReviews({ widgetId }: { widgetId: string }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !widgetId) return;
    let script: HTMLScriptElement | null = null;
    const load = () => {
      if (script) return;
      script = document.createElement("script");
      script.src = `https://cdn.trustindex.io/loader.js?${encodeURIComponent(widgetId)}`;
      script.defer = true;
      script.async = true;
      box.appendChild(script);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load();
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(box);
    return () => {
      io.disconnect();
      box.replaceChildren(); // drop the widget on unmount so a remount doesn't duplicate it
    };
  }, [widgetId]);

  if (!widgetId) return null;
  return <div ref={boxRef} className="mx-auto mt-12 min-h-[220px] max-w-[1200px]" aria-label="Customer reviews" />;
}

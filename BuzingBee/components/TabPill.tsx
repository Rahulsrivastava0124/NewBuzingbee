"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "framer-motion";

/** One option of a .tab-track. The honey pill slides to whichever option is chosen (aria-pressed or
 *  aria-selected). `track` names the row, so every row needs its own. */
export default function TabPill({ track, className = "", children, ...props }: ComponentProps<"button"> & { track: string }) {
  const reduce = useReducedMotion();
  const on = props["aria-pressed"] === true || props["aria-selected"] === true;
  return (
    <button type="button" {...props} className={`tab-pill ${className}`}>
      {on && (
        <motion.span
          layoutId={`tab-${track}`}
          aria-hidden="true"
          className="absolute inset-0 bg-[#fdb905]"
          style={{ borderRadius: 9999 }}
          transition={reduce ? { duration: 0 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}

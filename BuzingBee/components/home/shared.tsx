"use client";

import GradientTitle from "@/components/GradientTitle";
import type { ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";

/* Shared layout tokens and motion helpers for the homepage sections. */

export const WRAP = "max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12";
export const H2 = "text-[24px] sm:text-[28px] lg:text-[30px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink";
export const LEAD = "text-[17px] leading-relaxed text-slate";

/** Small uppercase label with honey bars, used above every section heading. */
export function Eyebrow({ children, align = "center" }: { children: ReactNode; align?: "center" | "left" }) {
  return (
    <p
      className={`flex items-center gap-4 text-[15px] font-semibold uppercase tracking-[0.08em] text-ink ${
        align === "center" ? "justify-center" : "justify-start"
      }`}
    >
      <span className="h-[3px] w-12 rounded-full bg-[#fdb905]" />
      {children}
      {align === "center" && <span className="h-[3px] w-12 rounded-full bg-[#fdb905]" />}
    </p>
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;

export const staggerList: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};
export const riseItem: Variants = {
  hidden: { y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

/** Lifts its children in once, when they scroll into view. Never starts them invisible: on a fast
 *  scroll, or before the scripts load, the section would be blank. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 32,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Section heading, revealed on scroll: eyebrow and H2 on the left, the lead on the right from lg up.
 *  `align="left"` keeps the lead under the H2, for headings that sit in a column of their own. */
export function SectionIntro({
  eyebrow,
  title,
  lead,
  align = "split",
  id,
}: {
  eyebrow: string;
  title: string;
  lead?: ReactNode;
  align?: "split" | "left";
  id?: string;
}) {
  const split = align === "split";
  return (
    <Reveal className={split ? "lg:flex lg:items-end lg:justify-between lg:gap-16" : ""}>
      <div>
        <Eyebrow align="left">{eyebrow}</Eyebrow>
        <h2 id={id} className={`${H2} mt-6 ${split ? "max-w-[24ch] lg:max-w-none" : "max-w-[20ch]"}`}>
          <GradientTitle>{title}</GradientTitle>
        </h2>
      </div>
      {lead && <p className={`mt-4 ${LEAD} ${split ? "max-w-[56ch] lg:mt-0 lg:w-[46%] lg:shrink-0" : "max-w-[52ch]"}`}>{lead}</p>}
    </Reveal>
  );
}

"use client";

import { Fragment, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { BarChart3, Compass, Eye, Zap } from "lucide-react";
import { MISSION, VISION } from "@/components/about/MissionVision";

gsap.registerPlugin(ScrollTrigger);

/**
 * Homepage "Our Mission" block.
 * GSAP ScrollTrigger scrubs the statement in word by word and draws a honey
 * underline under the three key phrases; Framer Motion staggers the pillar
 * cards and the vision card in when they enter the viewport.
 * Both respect prefers-reduced-motion (text and cards then render static).
 */

// phrases of the mission that get the drawn underline (must appear in MISSION)
const KEY_PHRASES = ["clear strategy", "fast execution", "measurable digital systems"];

// the three pillars are the mission's own key phrases
const PILLARS = [
  { label: "Clear strategy", icon: Compass },
  { label: "Fast execution", icon: Zap },
  { label: "Measurable systems", icon: BarChart3 },
];

type Word = { text: string; key: boolean };

// split the mission into words and flag the ones inside a key phrase
function splitMission(text: string): Word[] {
  const lower = text.toLowerCase();
  const keyRanges = KEY_PHRASES.map((p) => {
    const start = lower.indexOf(p);
    return [start, start + p.length] as const;
  }).filter(([s]) => s >= 0);
  const words: Word[] = [];
  let pos = 0;
  for (const word of text.split(" ")) {
    const start = lower.indexOf(word.toLowerCase(), pos);
    pos = start + word.length;
    words.push({ text: word, key: keyRanges.some(([s, e]) => start >= s && start < e) });
  }
  return words;
}

const WORDS = splitMission(MISSION);

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 140, damping: 18 } },
};

export default function MissionSection() {
  const textRef = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const words = el.querySelectorAll<HTMLSpanElement>("[data-word]");
      const lines = el.querySelectorAll<HTMLSpanElement>("[data-line]");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 45%", scrub: 0.6 },
      });
      tl.fromTo(
        words,
        { opacity: 0.12, yPercent: 40, filter: "blur(4px)" },
        { opacity: 1, yPercent: 0, filter: "blur(0px)", stagger: 0.08, ease: "power2.out" },
      ).fromTo(
        lines,
        { scaleX: 0 },
        { scaleX: 1, stagger: 0.15, ease: "power2.inOut", duration: 0.6 },
        "-=0.6",
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="mission" aria-labelledby="mission-heading" className="scroll-mt-4 bg-paper py-20 lg:py-28">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <p className="flex items-center justify-center gap-4 text-[15px] font-semibold uppercase tracking-[0.08em] text-ink">
          <span className="h-[3px] w-12 rounded-full bg-[#fdb905]" />
          Our Mission
          <span className="h-[3px] w-12 rounded-full bg-[#fdb905]" />
        </p>

        <h2
          id="mission-heading"
          ref={textRef}
          className="mx-auto mt-8 max-w-[24ch] text-center text-[30px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink sm:text-[42px] lg:text-[52px]"
        >
          {WORDS.map((w, i) => (
            <Fragment key={i}>
              <span data-word className="relative inline-block will-change-transform">
                {w.text}
                {w.key && (
                  <span
                    data-line
                    aria-hidden="true"
                    className="absolute -bottom-1 left-0 h-[6px] w-full origin-left rounded-full bg-[#fdb905]/70"
                  />
                )}
              </span>{" "}
            </Fragment>
          ))}
        </h2>

        <motion.ul
          variants={list}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="mx-auto mt-14 grid max-w-[960px] gap-4 sm:grid-cols-3"
        >
          {PILLARS.map(({ label, icon: Icon }) => (
            <motion.li
              key={label}
              variants={item}
              whileHover={reduce ? undefined : { y: -6 }}
              className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-paper p-5 shadow-[0_12px_30px_rgba(31,27,18,0.05)]"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fdb905]/20 text-ink">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="text-[17px] font-semibold text-ink">{label}</span>
            </motion.li>
          ))}
        </motion.ul>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 40, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-10 flex max-w-[960px] flex-col gap-5 rounded-[28px] bg-comb/60 p-8 sm:flex-row sm:items-center sm:p-10"
        >
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#fdb905] text-[#12141c]">
            <Eye className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold uppercase tracking-[0.08em] text-ink">Our Vision</h3>
            <p className="mt-2 text-[17px] leading-relaxed text-slate sm:text-[19px]">{VISION}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

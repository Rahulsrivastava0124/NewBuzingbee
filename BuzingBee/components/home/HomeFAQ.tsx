"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { HOME_FAQS } from "@/lib/home";
import { WRAP, SectionIntro, Reveal } from "./shared";

/*
 * 14. FAQ: accordion; Framer Motion animates height and the plus/cross icon.
 * Answers stay in the DOM order of the buttons and use aria-expanded/controls.
 */
export default function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  const baseId = useId();

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-4 bg-comb/50 py-20 lg:py-28">
      <div className={`${WRAP} grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16`}>
        <SectionIntro
          id="faq-heading"
          eyebrow="FAQ"
          align="left"
          title="Questions, answered"
          lead={
            <>
              Can&apos;t find what you need?{" "}
              <a href="/contact" className="font-semibold text-ink underline decoration-[#fdb905] decoration-2 underline-offset-4">
                Ask us directly
              </a>
              .
            </>
          }
        />
        <Reveal>
          <ul className="divide-y divide-ink/10 rounded-[28px] border border-ink/10 bg-surface px-6 sm:px-8">
            {HOME_FAQS.map((f, i) => {
              const isOpen = open === i;
              const panelId = `${baseId}-faq-${i}`;
              return (
                <li key={f.q}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-6 py-6 text-left text-[18px] font-semibold text-ink"
                    >
                      {f.q}
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: reduce ? 0 : 0.25 }}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          isOpen ? "bg-[#fdb905] text-[#12141c]" : "bg-ink/5 text-ink"
                        }`}
                      >
                        <Plus aria-hidden="true" className="h-5 w-5" />
                      </motion.span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-6 pr-12 text-[16px] leading-relaxed text-slate">{f.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

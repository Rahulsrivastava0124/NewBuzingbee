"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { HOME_FAQS } from "@/lib/home";
import { WRAP, SectionIntro, Reveal } from "./shared";

/*
 * 14. FAQ: accordion; Framer Motion animates height and the plus/cross icon.
 * Every answer stays mounted (so crawlers and AI assistants read all of them); buttons use aria-expanded/controls.
 */
export default function HomeFAQ({ faqs = HOME_FAQS }: { faqs?: typeof HOME_FAQS }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-4 bg-comb/50 py-10 lg:py-12">
      <div className={`${WRAP} grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16`}>
        <div>
          <SectionIntro
            id="faq-heading"
            eyebrow="FAQ"
            align="left"
            title="Frequently Asked Questions"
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
          {/* desktop only: fills the column beside the questions; phones go straight to them */}
          <img
            src="/assets/home/faq-support.webp"
            alt=""
            width={1040}
            height={826}
            loading="lazy"
            decoding="async"
            className="mt-8 hidden h-auto w-full max-w-[500px] lg:block"
          />
        </div>
        <Reveal>
          <ul className="divide-y divide-ink/10 rounded-[28px] border border-ink/10 bg-surface px-6 sm:px-8">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              // fixed ids (one FAQ per page) so server and browser always agree
              const panelId = `home-faq-${i}`;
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
                  {/* always mounted so every answer is in the HTML; closed panels collapse and leave the tab order */}
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    initial={false}
                    animate={isOpen ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-6 pr-12 text-[16px] leading-relaxed text-slate">{f.a}</p>
                  </motion.div>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

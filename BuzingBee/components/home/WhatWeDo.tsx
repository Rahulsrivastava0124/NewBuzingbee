"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CORE_SERVICES, NEW_YEAR_OFFER } from "@/lib/home";
import OfferButton from "./OfferButton";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 4. Core Services: one card per service page, showing the platforms each service covers. */
export default function WhatWeDo() {
  const reduce = useReducedMotion();
  // checked in the browser, so a cached page can't keep showing an offer that has ended
  const [offerOn, setOfferOn] = useState(false);
  useEffect(() => setOfferOn(Date.now() < Date.parse(NEW_YEAR_OFFER.endsAt)), []);
  return (
    <section id="about" aria-labelledby="what-heading" className="scroll-mt-4 bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="what-heading"
          eyebrow="Core Services"
          title={
            <>
              Everything You Need to{" "}
              <span className="bg-gradient-to-r from-[#6d3df2] via-[#9b3ff0] to-[#e0349a] bg-clip-text text-transparent">
                Grow Online
              </span>
            </>
          }
          lead="Search, ads, social media, websites and automation, done by one team and planned together around the customers you want to reach."
        />

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-8 grid gap-4 sm:gap-6 lg:mt-10 md:grid-cols-2 lg:grid-cols-3"
        >
          {CORE_SERVICES.map((p, i) => (
            <motion.li key={p.href} variants={riseItem}>
              <motion.a
                href={p.href}
                whileHover={reduce ? undefined : { y: -8 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-surface p-5 sm:p-8 shadow-[0_20px_50px_rgba(31,27,18,0.05)]"
              >
                {/* accent wash that grows on hover */}
                <span
                  aria-hidden="true"
                  className="absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-15 blur-2xl transition-transform duration-500 group-hover:scale-[2.2]"
                  style={{ background: p.accent }}
                />
                <span className="relative flex items-center justify-between">
                  {/* the platforms this service covers, as overlapping logo chips */}
                  <span aria-hidden="true" className="flex -space-x-2">
                    {p.logos.map(({ name, icon: Logo, color }) => (
                      <span
                        key={name}
                        title={name}
                        className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/10 bg-white text-[#12141c] shadow-sm ring-4 ring-surface transition-transform duration-300 group-hover:-translate-y-0.5"
                      >
                        <Logo className="h-6 w-6" style={color ? { color } : undefined} />
                      </span>
                    ))}
                  </span>
                  <span className="text-[15px] font-semibold text-slate">{String(i + 1).padStart(2, "0")}</span>
                </span>
                <h3 className="relative mt-4 text-[20px] font-semibold sm:mt-8 sm:text-[22px] text-ink">{p.title}</h3>
                <p className="relative mt-2 flex-1 text-[16px] sm:mt-3 leading-relaxed text-slate">{p.summary}</p>
                {/* logo names for screen readers, since the chips are pictures */}
                <span className="sr-only">Platforms: {p.logos.map((l) => l.name).join(", ")}</span>
                {/* looks like a button; the whole card is the link */}
                {offerOn ? (
                  <OfferButton cta={p.cta} offer={p.offer} index={i} />
                ) : (
                  <span className="btn-honey relative mt-5 self-start sm:mt-8 font-semibold">
                    {p.cta}
                    <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                )}
              </motion.a>
            </motion.li>
          ))}
        </motion.ul>
        {offerOn && <p className="mt-6 text-center text-[15px] text-slate">{NEW_YEAR_OFFER.terms}</p>}
      </div>
    </section>
  );
}

"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PILLARS } from "@/lib/home";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 4. Core Services: the three service pillars, each linking to its service page. */
export default function WhatWeDo() {
  const reduce = useReducedMotion();
  return (
    <section id="about" aria-labelledby="what-heading" className="scroll-mt-4 bg-paper py-20 lg:py-28">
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
          lead="Three kinds of work, done by one team: automation that saves time, websites that bring enquiries, and marketing that brings customers."
        />

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-14 grid gap-6 md:grid-cols-3"
        >
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <motion.li key={p.id} variants={riseItem}>
                <motion.a
                  href={p.href}
                  whileHover={reduce ? undefined : { y: -8 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-ink/10 bg-surface p-8 shadow-[0_20px_50px_rgba(31,27,18,0.05)]"
                >
                  {/* accent wash that grows on hover */}
                  <span
                    aria-hidden="true"
                    className="absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-15 blur-2xl transition-transform duration-500 group-hover:scale-[2.2]"
                    style={{ background: p.accent }}
                  />
                  <span className="relative flex items-center justify-between">
                    <span
                      className="inline-flex h-14 w-14 items-center justify-center rounded-2xl"
                      style={{ background: `${p.accent}1f`, color: p.accent }}
                    >
                      <Icon className="h-7 w-7" />
                    </span>
                    <span className="text-[15px] font-semibold text-slate">{p.number}</span>
                  </span>
                  <h3 className="relative mt-8 text-[22px] font-semibold text-ink">{p.eyebrow}</h3>
                  <p className="relative mt-3 flex-1 text-[16px] leading-relaxed text-slate">
                    {p.summary}
                  </p>
                  <span className="relative mt-8 inline-flex items-center gap-2 font-semibold text-ink">
                    {p.serviceCta}
                    <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </motion.a>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
    </section>
  );
}

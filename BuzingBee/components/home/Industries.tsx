"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { INDUSTRIES } from "@/lib/home";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 11. Industries We Serve: each sector links to the service that fits it best. */
export default function Industries() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="industries-heading" className="bg-paper py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="industries-heading"
          eyebrow="Industries We Serve"
          title="Digital Marketing for Your Industry"
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-10 grid gap-4 lg:mt-12 sm:grid-cols-2 lg:grid-cols-3"
        >
          {INDUSTRIES.map(({ name, desc, icon: Icon, href }) => (
            <motion.li key={name} variants={riseItem}>
              <a
                href={href}
                className="group flex h-full items-start gap-5 rounded-2xl border border-ink/10 bg-surface p-6 transition-colors hover:border-[#fdb905]"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fdb905]/20 text-ink transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-3">
                    <h3 className="text-[18px] font-semibold text-ink">{name}</h3>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-slate transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                  </span>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate">{desc}</p>
                </span>
              </a>
            </motion.li>
          ))}
        </motion.ul>
        <div className="mt-10 text-center">
          <a href="/services" className="btn-light">
            Discover Industry-Specific Solutions
            <ArrowUpRight className="h-5 w-5" />
          </a>
        </div>
      </div>
    </section>
  );
}

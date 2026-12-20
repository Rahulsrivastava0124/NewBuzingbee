"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { HOME_PACKAGES } from "@/lib/home";
import { WRAP, SectionIntro, Reveal, staggerList, riseItem } from "./shared";

/* 14. Pricing: package types; quotes are customized, website plans are on /pricing. */
export default function PricingPreview() {
  const reduce = useReducedMotion();
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-4 bg-paper py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="pricing-heading"
          eyebrow="Pricing"
          title="Pricing That Fits Your Business"
          lead="Every business needs something different, so we quote for marketing, websites and automation after we understand what you need. Startup, small business or established brand, you only pay for the work that makes sense for you."
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-10 grid gap-6 lg:mt-12 md:grid-cols-3"
        >
          {HOME_PACKAGES.map(({ title, desc, icon: Icon }) => (
            <motion.li
              key={title}
              variants={riseItem}
              whileHover={reduce ? undefined : { y: -8 }}
              className="rounded-[28px] border border-ink/10 bg-surface p-8"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#fdb905]/20 text-ink">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-6 text-[20px] font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-slate">{desc}</p>
            </motion.li>
          ))}
        </motion.ul>
        <Reveal className="mt-10 text-center">
          <p className="text-[20px] font-semibold text-ink">Tell us what you need and get a clear quote within a day.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <a href="/contact" className="btn-honey">
              Get a Quote
              <ArrowUpRight className="h-5 w-5" />
            </a>
            <a href="/pricing" className="btn-light">
              See website plans
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

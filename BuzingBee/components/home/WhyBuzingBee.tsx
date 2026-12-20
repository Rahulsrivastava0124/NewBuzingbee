"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HOME_REASONS } from "@/lib/home";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 6. Why Choose BuzingBee: eight reasons. */
export default function WhyBuzingBee() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="why-heading" className="bg-comb/50 py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="why-heading"
          eyebrow="Why Choose BuzingBee"
          title="Why Businesses Choose BuzingBee"
          lead="Ads alone rarely fix a business. You need the right plan, a website that works and a team that understands your goals."
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-10 grid gap-5 lg:mt-12 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HOME_REASONS.map(({ title, description, icon: Icon }, i) => (
            <motion.li
              key={title}
              variants={riseItem}
              whileHover={reduce ? undefined : { y: -6, rotate: i % 2 ? 0.6 : -0.6 }}
              className="rounded-2xl border border-ink/10 bg-surface p-7"
            >
              <motion.span
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#fdb905]/20 text-ink"
                whileHover={reduce ? undefined : { rotate: 12, scale: 1.08 }}
              >
                <Icon className="h-6 w-6" />
              </motion.span>
              <h3 className="mt-5 text-[19px] font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-slate">{description}</p>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

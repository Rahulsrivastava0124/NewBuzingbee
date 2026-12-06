"use client";

import { motion, useReducedMotion } from "framer-motion";
import { reasons } from "@/components/about/WhyUs";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 4. Why BuzingBee: the same six reasons as the About page. */
export default function WhyBuzingBee() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="why-heading" className="bg-comb/50 py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="why-heading"
          eyebrow="Why BuzingBee"
          title="A focused team that treats your growth like its own"
          lead="Simple processes, modern tooling, and a team that treats your growth like a shared mission."
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {reasons.map(({ title, description, icon: Icon }, i) => (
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

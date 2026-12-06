"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { pricingPlans } from "@/lib/data";
import { WRAP, SectionIntro, Reveal, staggerList, riseItem } from "./shared";

const FEATURES_SHOWN = 6;

/*
 * 13. Pricing / Engagement: the website plans from /pricing (same data, monthly view,
 * first few features), plus a pointer to custom and per-service plans.
 */
export default function PricingPreview() {
  const reduce = useReducedMotion();
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-4 bg-paper py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="pricing-heading"
          eyebrow="Pricing"
          title="Clear plans, no surprises"
          lead="Start with a website plan, or ask for a custom quote for marketing, automation and app projects."
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-14 grid items-stretch gap-6 lg:grid-cols-3"
        >
          {pricingPlans.map((plan) => (
            <motion.li
              key={plan.id}
              variants={riseItem}
              whileHover={reduce ? undefined : { y: -8 }}
              className={`relative flex flex-col rounded-[28px] border p-8 ${
                plan.featured
                  ? "border-[#fdb905] bg-[#12141c] text-white shadow-[0_30px_60px_rgba(18,20,28,0.25)]"
                  : "border-ink/10 bg-surface text-ink"
              }`}
            >
              {plan.featured && (
                <span className="absolute -top-3.5 left-8 rounded-full bg-[#fdb905] px-3 py-1 text-[13px] font-semibold text-[#12141c]">
                  Most popular
                </span>
              )}
              <h3 className={`text-[20px] font-semibold ${plan.featured ? "text-white" : "text-ink"}`}>{plan.name}</h3>
              <p className={`mt-2 text-[15px] ${plan.featured ? "text-white/70" : "text-slate"}`}>{plan.description}</p>
              <p className="mt-6">
                <span className="text-[44px] font-bold tracking-[-0.03em]">
                  {plan.currency}
                  {plan.monthlyPrice.toLocaleString("en-IN")}
                </span>
                <span className={plan.featured ? "text-white/60" : "text-slate"}>/month</span>
              </p>
              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.slice(0, FEATURES_SHOWN).map((f) => (
                  <li key={f} className="flex gap-3 text-[15px]">
                    <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#fdb905]" />
                    {f}
                  </li>
                ))}
                {plan.features.length > FEATURES_SHOWN && (
                  <li className={`pl-8 text-[15px] ${plan.featured ? "text-white/60" : "text-slate"}`}>
                    + {plan.features.length - FEATURES_SHOWN} more
                  </li>
                )}
              </ul>
              <a
                href="/pricing"
                className={`mt-8 ${plan.featured ? "btn-honey" : "btn-light"} justify-center`}
              >
                See plan details
                <ArrowUpRight className="h-5 w-5" />
              </a>
            </motion.li>
          ))}
        </motion.ul>
        <Reveal className="mt-10 text-center">
          <p className="text-[16px] text-slate">
            Yearly billing and per-service plans are on the{" "}
            <a href="/pricing" className="font-semibold text-ink underline decoration-[#fdb905] decoration-2 underline-offset-4">
              pricing page
            </a>
            .
          </p>
        </Reveal>
      </div>
    </section>
  );
}

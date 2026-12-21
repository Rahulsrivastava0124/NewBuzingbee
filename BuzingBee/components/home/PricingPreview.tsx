"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { pricingPlans } from "@/lib/data";
import { WRAP, SectionIntro, Reveal, staggerList, riseItem } from "./shared";

/* 14. Pricing: the website plans with a monthly/yearly toggle (design adapted from the
   21st.dev "Pricing Section with Monthly/Yearly Toggle"). Full feature lists are on /pricing. */

type Billing = "monthly" | "yearly";
const FEATURES_SHOWN = 6;

// Counts from the old price to the new one when the billing period changes
function Price({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 500);
      const v = start + (value - start) * (1 - (1 - t) ** 3);
      from.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);
  return <>{Math.round(shown).toLocaleString("en-IN")}</>;
}

// Corner brackets around the featured plan
const BRACKETS = [
  "-left-2 -top-2 border-l-2 border-t-2",
  "-right-2 -top-2 border-r-2 border-t-2",
  "-bottom-2 -left-2 border-b-2 border-l-2",
  "-bottom-2 -right-2 border-b-2 border-r-2",
];

export default function PricingPreview() {
  const reduce = useReducedMotion();
  const [billing, setBilling] = useState<Billing>("monthly");
  const yearly = billing === "yearly";

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-4 bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="pricing-heading"
          eyebrow="Pricing"
          title="Website Plans That Fit Your Business"
          lead="Domain, hosting, SSL and support included. Marketing and automation are quoted after we understand what you need."
        />

        {/* Billing toggle: a pill slides under the active option */}
        <Reveal className="mt-8 flex justify-center">
          <div role="group" aria-label="Billing period" className="relative inline-grid grid-cols-2 rounded-full border border-ink/10 bg-surface p-1">
            <span
              aria-hidden
              className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#fdb905] transition-transform duration-300 ease-out"
              style={{ transform: yearly ? "translateX(100%)" : "none" }}
            />
            {(["monthly", "yearly"] as const).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={billing === b}
                onClick={() => setBilling(b)}
                className={`relative z-10 rounded-full px-6 py-2 text-sm font-semibold capitalize transition-colors ${
                  billing === b ? "text-[#12141c]" : "text-slate hover:text-ink"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </Reveal>

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-8 grid items-stretch gap-6 lg:mt-10 md:grid-cols-3"
        >
          {pricingPlans.map((plan) => {
            const hot = plan.featured;
            const saving = plan.monthlyPrice * 12 - plan.yearlyPrice;
            const href = plan.id === "basic" ? "/contact?plan=basic" : `/contact?plan=${plan.id}&intent=enquiry`;
            return (
              <motion.li key={plan.id} variants={riseItem} className="relative flex">
                {hot &&
                  BRACKETS.map((c) => (
                    <span key={c} aria-hidden className={`pointer-events-none absolute h-4 w-4 border-[#fdb905] ${c}`} />
                  ))}
                <article
                  className={`flex w-full flex-col rounded-[28px] border p-8 ${
                    hot ? "border-transparent bg-[#12141c] text-white" : "border-ink/10 bg-surface text-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className={`text-[20px] font-semibold ${hot ? "text-white" : "text-ink"}`}>{plan.name}</h3>
                    {hot && (
                      <span className="rounded-full bg-[#fdb905] px-3 py-1 text-xs font-bold text-[#12141c]">Most popular</span>
                    )}
                  </div>
                  <p className={`mt-2 text-[15px] leading-relaxed ${hot ? "text-white/70" : "text-slate"}`}>{plan.description}</p>

                  <p className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-[36px] font-bold tracking-tight">
                      {plan.currency}
                      <Price value={yearly ? plan.yearlyPrice : plan.monthlyPrice} />
                    </span>
                    <span className={`text-sm ${hot ? "text-white/60" : "text-slate"}`}>/ {yearly ? "year" : "month"}</span>
                  </p>
                  <p className={`mt-1 h-5 text-sm font-medium ${hot ? "text-[#fdb905]" : "text-[#b07f00] dark:text-[#fdb905]"}`}>
                    {yearly && saving > 0 ? `Save ${plan.currency}${saving.toLocaleString("en-IN")} a year` : ""}
                  </p>

                  <ul className="mt-6 space-y-3">
                    {plan.features.slice(0, FEATURES_SHOWN).map((f) => (
                      <li key={f} className="flex gap-2.5 text-[15px]">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#fdb905]" />
                        <span className={hot ? "text-white/85" : "text-ink/85"}>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/pricing"
                    className={`mt-3 text-sm font-medium underline-offset-4 hover:underline ${hot ? "text-white/60" : "text-slate"}`}
                  >
                    + {plan.features.length - FEATURES_SHOWN} more features
                  </Link>
                  <div className="mt-auto pt-7">
                    <Link href={href} className={`w-full justify-center ${hot ? "btn-honey" : "btn-light"}`}>
                      {plan.id === "basic" ? "Get Started" : "Enquire Now"}
                      <ArrowUpRight className="h-5 w-5" />
                    </Link>
                  </div>
                </article>
              </motion.li>
            );
          })}
        </motion.ul>

        <Reveal className="mt-8 text-center">
          <p className="text-[18px] font-semibold text-ink">Need marketing or automation too? Get a clear quote within a day.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-4">
            <a href="/contact" className="btn-honey">
              Get a Quote
              <ArrowUpRight className="h-5 w-5" />
            </a>
            <a href="/pricing" className="btn-light">
              See all plans
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

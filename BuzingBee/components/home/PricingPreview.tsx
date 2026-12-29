"use client";

import TabPill from "@/components/TabPill";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import AuditButton from "@/components/AuditButton";
import { PlanName } from "@/components/GradientTitle";
import PlanDetails from "@/components/PlanDetails";
import PlanGain from "@/components/PlanGain";
import PlanSwiper from "@/components/PlanSwiper";
import { pricingPlans, servicePlansByCategory } from "@/lib/data";
import { WRAP, SectionIntro, Reveal, staggerList, riseItem } from "./shared";

/* Pricing: a tab per service with its plans, the same ones as on /pricing (lib/data.ts). Websites come
   first and have a monthly/yearly toggle (design adapted from the 21st.dev "Pricing Section with
   Monthly/Yearly Toggle"). `websitesOnly` leaves the tabs out, for the website service pages. */

type Billing = "monthly" | "yearly";
const FEATURES_SHOWN = 8;

const WEBSITES = "websites";
const TABS = [{ id: WEBSITES, label: "Websites" }, ...servicePlansByCategory.map(({ id, label }) => ({ id, label }))];

// one card, whichever list the plan comes from; `amount` counts up and down, `price` is shown as written
type Card = {
  name: string;
  description: string;
  features: string[];
  featured: boolean;
  amount?: number;
  price?: string;
  period: string;
  saving?: number;
  href: string;
};

function cardsFor(tab: string, yearly: boolean): Card[] {
  const service = servicePlansByCategory.find((c) => c.id === tab);
  if (service)
    return service.plans.map((plan, i) => ({
      ...plan,
      featured: i === 1,
      period: plan.period === "/month" ? "/ month" : plan.period,
      href: `/contact?service=${service.id}&plan=${encodeURIComponent(plan.name)}`,
    }));
  return pricingPlans.map((plan) => ({
    ...plan,
    amount: yearly ? plan.yearlyPrice : plan.monthlyPrice,
    period: yearly ? "/ year" : "/ month",
    saving: yearly ? plan.monthlyPrice * 12 - plan.yearlyPrice : 0,
    href: `/contact?plan=${plan.id}`,
  }));
}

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

// scalloped edge of the sticker: 14 bumps around a circle, in a 100 × 100 box
const STICKER_EDGE = (() => {
  const at = (r: number, i: number) => {
    const t = (i * Math.PI) / 14;
    return `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`;
  };
  return `M${at(41, 0)}${Array.from({ length: 14 }, (_, i) => `Q${at(52, i * 2 + 1)} ${at(41, i * 2 + 2)}`).join("")}Z`;
})();

// "Value Pack" sticker, stuck over the corner of the middle plan
function ValueSticker() {
  return (
    <span className="pointer-events-none absolute -right-2 -top-7 z-10 flex h-[92px] w-[92px] rotate-12 items-center justify-center drop-shadow-[0_6px_10px_rgba(18,20,28,0.3)] sm:-right-5">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 h-full w-full">
        <path d={STICKER_EDGE} fill="#fdb905" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="#12141c" strokeOpacity="0.35" strokeDasharray="2.5 3" />
        <clipPath id="sticker-edge" clipPathUnits="objectBoundingBox">
          <path d={STICKER_EDGE} transform="scale(0.01)" />
        </clipPath>
      </svg>
      {/* light sweeping across, cut to the sticker's shape */}
      <span aria-hidden="true" className="absolute inset-0 [clip-path:url(#sticker-edge)]">
        <span className="offer-shine" />
      </span>
      <span className="relative text-center text-[15px] font-extrabold uppercase leading-[1.05] text-[#12141c]">
        Value
        <br />
        Pack
      </span>
    </span>
  );
}

export default function PricingPreview({ websitesOnly = false }: { websitesOnly?: boolean }) {
  const reduce = useReducedMotion();
  const [billing, setBilling] = useState<Billing>("monthly");
  const yearly = billing === "yearly";
  const [tab, setTab] = useState(WEBSITES);
  const note = servicePlansByCategory.find((c) => c.id === tab)?.note;
  const [details, setDetails] = useState<Card | null>(null); // the plan open in the popup
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // arrow keys, Home and End move between the tabs
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const last = TABS.length - 1;
    const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTab(TABS[to].id);
    tabRefs.current[to]?.focus();
  };

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-4 overflow-x-clip bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="pricing-heading"
          eyebrow="Pricing"
          title={websitesOnly ? "Website Plans That Fit Your Business" : "Plans and Prices for Every Service"}
          lead={
            websitesOnly
              ? "Every plan includes the first year of domain, hosting and maintenance, with SSL."
              : "Pick a service to see its plans. For ads, your ad budget is separate and paid directly to Google or Meta."
          }
        />

        {/* services on the left, billing period on the right; stacked below xl */}
        <div
          className={`mt-8 flex flex-col gap-5 xl:flex-row xl:items-start xl:gap-6 ${websitesOnly ? "items-center xl:justify-center" : "xl:justify-between"}`}
        >
          {/* one tab per service; the row scrolls sideways on phones */}
          {!websitesOnly && (
            <Reveal className="tab-scroll">
              <div role="tablist" aria-label="Services" className="tab-track mx-auto xl:mx-0">
                {TABS.map((t, i) => (
                  <TabPill
                    track="home-pricing"
                    key={t.id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    role="tab"
                    id={`pricing-tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls="pricing-plans"
                    tabIndex={tab === t.id ? 0 : -1}
                    onClick={(e) => {
                      setTab(t.id);
                      // bring a half-hidden tab into the middle of the row
                      const row = e.currentTarget.closest<HTMLElement>(".tab-scroll");
                      row?.scrollTo({
                        left: e.currentTarget.offsetLeft - (row.clientWidth - e.currentTarget.offsetWidth) / 2,
                        behavior: reduce ? "auto" : "smooth",
                      });
                    }}
                    onKeyDown={(e) => onTabKey(e, i)}
                  >
                    {t.label}
                  </TabPill>
                ))}
              </div>
            </Reveal>
          )}

          {/* Billing toggle: a pill slides under the active option */}
          {tab === WEBSITES ? (
            <Reveal className="flex shrink-0 self-center xl:self-auto">
              <div
                role="group"
                aria-label="Billing period"
                className="relative inline-grid grid-cols-2 rounded-full border border-ink/10 bg-surface p-1"
              >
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
          ) : (
            <p className="flex min-h-[46px] shrink-0 items-center self-center xl:self-auto text-[15px] font-semibold text-slate">
              {cardsFor(tab, false)[0].period === "/ month" ? "Billed monthly" : "One-time price"}
            </p>
          )}
        </div>

        <div id="pricing-plans" {...(!websitesOnly && { role: "tabpanel", "aria-labelledby": `pricing-tab-${tab}` })}>
          <motion.div
            key={tab}
            variants={staggerList}
            initial={reduce ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-8 lg:mt-10"
          >
            <PlanSwiper>
            {cardsFor(tab, yearly).map((plan) => {
              const hot = plan.featured;
              return (
                <motion.div key={plan.name} variants={riseItem} className="relative flex w-full">
                  {hot &&
                    BRACKETS.map((c) => (
                      <span key={c} aria-hidden className={`pointer-events-none absolute h-4 w-4 border-[#fdb905] ${c}`} />
                    ))}
                  {hot && <ValueSticker />}
                  <article
                    className={`flex w-full flex-col rounded-[28px] border px-4 py-6 sm:p-6 ${
                      hot ? "border-transparent bg-[#12141c] text-white" : "border-ink/10 bg-surface text-ink"
                    }`}
                  >
                    {/* the featured card keeps its corner free for the sticker */}
                    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${hot ? "pr-14" : ""}`}>
                      <h3 className={`text-[20px] font-semibold ${hot ? "text-white" : "text-ink"}`}><PlanName name={plan.name} on={hot ? "dark" : undefined} /></h3>
                      <PlanGain plan={plan.name} dark={hot} />
                    </div>
                    <p className={`mt-2 text-[15px] leading-relaxed ${hot ? "text-white/70" : "text-slate"}`}>{plan.description}</p>

                    <p className="mt-6 flex items-baseline gap-1.5">
                      <span className="text-[36px] font-bold tracking-tight">
                        {plan.amount === undefined ? (
                          plan.price
                        ) : (
                          <>
                            ₹<Price value={plan.amount} />
                          </>
                        )}
                      </span>
                      <span className={`text-sm ${hot ? "text-white/60" : "text-slate"}`}>{plan.period}</span>
                    </p>
                    {plan.saving !== undefined && (
                      <p className={`mt-1 h-5 text-sm font-medium ${hot ? "text-[#fdb905]" : "text-[#b07f00] dark:text-[#fdb905]"}`}>
                        {plan.saving > 0 && `Save ₹${plan.saving.toLocaleString("en-IN")} a year`}
                      </p>
                    )}

                    <ul className="mt-6 space-y-3">
                      {plan.features.slice(0, FEATURES_SHOWN).map((f) => (
                        <li key={f} className="flex gap-2 text-pretty text-[clamp(13.5px,4vw,15px)]">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#fdb905]" />
                          <span className={hot ? "text-white/85" : "text-ink/85"}>{f}</span>
                        </li>
                      ))}
                    </ul>
                    {plan.features.length > FEATURES_SHOWN && (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setDetails(plan)}
                        className={`mt-3 self-start text-sm font-medium underline-offset-4 hover:underline ${hot ? "text-white/60" : "text-slate"}`}
                      >
                        + {plan.features.length - FEATURES_SHOWN} more features
                      </button>
                    )}
                    <div className="mt-auto pt-7">
                      <Link href={plan.href} className={`w-full justify-center ${hot ? "btn-honey" : "btn-light"}`}>
                        Enquire Now
                        <ArrowUpRight className="h-5 w-5" />
                      </Link>
                    </div>
                  </article>
                </motion.div>
              );
            })}
            </PlanSwiper>
            {note && <p className="mx-auto mt-6 max-w-4xl text-center text-sm leading-relaxed text-slate">{note}</p>}
          </motion.div>
        </div>

        <Reveal className="mt-8 text-center">
          <p className="text-[18px] font-semibold text-ink">Not sure which plan fits? Ask us and we will suggest one.</p>
          <div className="btn-row mt-5 flex flex-wrap justify-center gap-4">
            <AuditButton className="btn-honey">
              <ArrowUpRight className="h-5 w-5" />
            </AuditButton>
            <a href="/pricing" className="btn-light">
              See all plans
            </a>
          </div>
        </Reveal>
      </div>

      {details?.amount !== undefined && (
        <PlanDetails {...details} price={details.amount} period={yearly ? "year" : "month"} onClose={() => setDetails(null)} />
      )}
    </section>
  );
}

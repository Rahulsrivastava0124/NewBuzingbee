"use client";

import { useRef, useState, type ComponentType, type CSSProperties } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import {
  SiFacebook,
  SiGoogleads,
  SiGoogleanalytics,
  SiGooglegemini,
  SiGooglemaps,
  SiInstagram,
  SiMeta,
  SiNextdotjs,
  SiOpenai,
  SiReact,
  SiWordpress,
  SiYoutube,
} from "react-icons/si";
import { openAuditPopup } from "@/lib/audit-popup";
import { WRAP, SectionIntro, Reveal, staggerList, riseItem } from "@/components/home/shared";
import {
  BUSINESS_TYPES,
  COMBO_DISCOUNT,
  STARTUP_COMBOS,
  STARTUP_SERVICES,
  comboTotal,
  pickServices,
  rupees,
  type StartupServiceId,
} from "@/lib/startupPlans";

type Logo = { name: string; icon: ComponentType<{ className?: string; style?: CSSProperties }>; color?: string };

// the tools each service runs on; the first is the main logo
const LOGOS: Record<StartupServiceId, Logo[]> = {
  website: [
    { name: "WordPress", icon: SiWordpress, color: "#21759b" },
    { name: "Google Analytics", icon: SiGoogleanalytics, color: "#e37400" },
  ],
  local: [
    { name: "Google Maps", icon: SiGooglemaps, color: "#34a853" },
    { name: "Google", icon: FcGoogle },
  ],
  "social-seo": [
    { name: "Google", icon: FcGoogle },
    { name: "Instagram", icon: SiInstagram, color: "#e4405f" },
    { name: "Facebook", icon: SiFacebook, color: "#0866ff" },
    { name: "YouTube", icon: SiYoutube, color: "#ff0000" },
  ],
  ads: [
    { name: "Google Ads", icon: SiGoogleads, color: "#4285f4" },
    { name: "Google", icon: FcGoogle },
    { name: "Meta", icon: SiMeta, color: "#0081fb" },
  ],
  whatsapp: [{ name: "WhatsApp", icon: FaWhatsapp, color: "#25d366" }],
  ai: [
    { name: "OpenAI", icon: SiOpenai, color: "#12141c" },
    { name: "Gemini", icon: SiGooglegemini, color: "#8e75f0" },
  ],
  mvp: [
    { name: "React", icon: SiReact, color: "#149eca" },
    { name: "Next.js", icon: SiNextdotjs, color: "#12141c" },
  ],
};

// always on white, also in dark mode, so every logo keeps its own colours
export function ServiceIcon({ id }: { id: StartupServiceId }) {
  const { icon: Icon, color } = LOGOS[id][0];
  return (
    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#12141c]/10 bg-white shadow-[0_4px_12px_rgba(18,20,28,0.08)]">
      <Icon className="h-6 w-6" style={{ color }} aria-hidden="true" />
    </span>
  );
}

/** Every logo of a plan's services, each once; the service names stay for screen readers. */
export function PlanLogos({ ids }: { ids: StartupServiceId[] }) {
  const logos = ids.flatMap((id) => LOGOS[id]).filter((l, i, all) => all.findIndex((x) => x.name === l.name) === i);
  return (
    <div className="mt-3 flex flex-wrap gap-1 sm:gap-1.5">
      <span className="sr-only">
        {pickServices(ids)
          .map((s) => s.name)
          .join(", ")}
      </span>
      {logos.map(({ name, icon: Icon, color }) => (
        <span
          key={name}
          title={name}
          className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-md bg-white shadow-[0_2px_6px_rgba(18,20,28,0.14)] sm:h-8 sm:w-8 sm:rounded-lg lg:h-6 lg:w-6 xl:h-7 xl:w-7"
        >
          <Icon className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px] lg:h-3.5 lg:w-3.5 xl:h-4 xl:w-4" style={{ color }} aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}

function ServiceName({ id, name }: { id: StartupServiceId; name: string }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[16px] font-semibold">
      {name}
      <span className="inline-flex gap-1">
        {LOGOS[id].slice(1).map(({ name: brand, icon: Icon, color }) => (
          <span
            key={brand}
            title={brand}
            className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-[#12141c]/10 bg-white"
          >
            <Icon className="h-3 w-3" style={{ color }} aria-hidden="true" />
          </span>
        ))}
      </span>
    </span>
  );
}

// the plan's name and services go into the enquiry, so the team sees what was picked
const enquire = (name: string, ids: StartupServiceId[]) =>
  openAuditPopup(
    `the ${name} (${pickServices(ids)
      .map((s) => s.name)
      .join(" + ")})`,
  );

function Total({ ids, dark }: { ids: StartupServiceId[]; dark?: boolean }) {
  const { monthly, once, full, discounted } = comboTotal(ids);
  const soft = dark ? "text-white/60" : "text-slate";
  return (
    <div>
      {/* one line: price, regular price, discount; wraps only on very narrow phones */}
      <p className={`flex flex-wrap items-baseline gap-x-2 whitespace-nowrap text-[14px] ${soft}`}>
        <span>
          <span className={`text-[28px] font-bold tracking-tight sm:text-[30px] ${dark ? "text-white" : "text-ink"}`}>
            {rupees(monthly || once)}
          </span>{" "}
          {monthly ? "/ month" : "one-time"}
        </span>
        {discounted && (
          <>
            <s>
              <span className="sr-only">Regular price </span>
              {rupees(full.monthly)}
            </s>
            <span
              className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                dark
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
              }`}
            >
              {COMBO_DISCOUNT}% off
            </span>
          </>
        )}
      </p>
      <p className={`min-h-5 text-sm ${soft}`}>
        {monthly > 0 && once > 0 && (
          <>
            + <span className={`font-semibold ${dark ? "text-white" : "text-ink"}`}>{rupees(once)}</span> once for{" "}
            {pickServices(ids)
              .filter((s) => s.billing === "once")
              .map((s) => s.name)
              .join(" and ")}
          </>
        )}
      </p>
    </div>
  );
}

/** A honeycomb-cell sticker, stuck over the top edge of the plan we suggest. */
function PickSticker() {
  return (
    <span className="absolute -top-6 right-5 h-[92px] w-[84px] rotate-[8deg] drop-shadow-[0_6px_10px_rgba(18,20,28,0.28)] sm:right-7">
      <svg viewBox="0 0 84 92" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M42 6 78 26v40L42 86 6 66V26z" fill="#fdb905" stroke="#fdb905" strokeWidth="10" strokeLinejoin="round" />
        <path
          d="M42 10 74.5 28v36L42 82 9.5 64V28z"
          fill="none"
          stroke="#12141c"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeDasharray="4 4"
        />
      </svg>
      <span className="relative flex h-full flex-col items-center justify-center font-bold leading-[1.05] text-[#12141c]">
        <span className="text-[13px]">Our</span>
        <span className="text-[21px] tracking-tight">Pick</span>
      </span>
    </span>
  );
}

/** A honey tick that pops in and draws itself when it scrolls into view. Drawn by default: the animation
    only plays over it (.tick-draw in globals.css), so the tick shows even if the animation never runs. */
function DrawnTick({ index }: { index: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      className={`mt-0.5 h-[19px] w-[19px] shrink-0 ${inView ? "tick-draw" : ""}`}
      style={{ "--tick-delay": `${0.3 + index * 0.18}s` } as CSSProperties}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="12" fill="#fdb905" />
      <path
        d="M6.8 12.6l3.5 3.5 7-7.6"
        pathLength={1}
        fill="none"
        stroke="#12141c"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The three ready-made combinations, by stage. */
export function StartupCombos() {
  const reduce = useReducedMotion();
  return (
    <section id="plans" aria-labelledby="plans-heading" className="scroll-mt-24 bg-comb/50 py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="plans-heading"
          eyebrow="Startup Plans"
          title="Pick the Plan for Your Stage"
          lead="Each plan joins the few services that work best together at that point, so you do not pay for everything at once."
        />
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-8 grid items-stretch gap-6 lg:mt-10 lg:grid-cols-3"
        >
          {STARTUP_COMBOS.map((combo) => {
            const hot = combo.featured;
            return (
              <motion.li key={combo.id} variants={riseItem} className="flex">
                <article
                  className={`relative flex w-full flex-col rounded-[28px] border p-6 sm:p-8 ${
                    hot ? "border-transparent bg-[#12141c] text-white dark:border-[#fdb905]/60" : "border-ink/10 bg-surface text-ink"
                  }`}
                >
                  {hot && <PickSticker />}
                  <p className={`text-[13px] font-semibold ${hot ? "text-[#fdb905]" : "text-slate"}`}>{combo.stage}</p>
                  <h3 className={`mt-2 text-[24px] font-semibold tracking-[-0.02em] ${hot ? "text-white" : "text-ink"}`}>{combo.name}</h3>
                  <p className={`mt-1 text-[16px] ${hot ? "text-white/80" : "text-ink/80"}`}>{combo.goal}</p>
                  <div className="mt-5">
                    <Total ids={combo.services} dark={hot} />
                  </div>
                  <ul className={`mt-5 space-y-5 border-t pt-6 ${hot ? "border-white/15" : "border-ink/10"}`}>
                    {pickServices(combo.services).map((s) => (
                      <li key={s.id} className="flex gap-3.5">
                        <ServiceIcon id={s.id} />
                        <div>
                          <ServiceName id={s.id} name={s.name} />
                          <ul className={`mt-2 space-y-1.5 text-[14px] leading-relaxed ${hot ? "text-white/70" : "text-slate"}`}>
                            {s.points.map((point, i) => (
                              <li key={point} className="flex gap-2">
                                <DrawnTick index={i} />
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-7">
                    <p className={`mb-4 text-[14px] ${hot ? "text-white/70" : "text-slate"}`}>
                      <span className={`font-semibold ${hot ? "text-white" : "text-ink"}`}>Best for:</span> {combo.bestFor}
                    </p>
                    <button
                      type="button"
                      onClick={() => enquire(`${combo.name} startup plan`, combo.services)}
                      className={`w-full ${hot ? "btn-honey" : "btn-light"}`}
                    >
                      Start with {combo.name}
                      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              </motion.li>
            );
          })}
        </motion.ul>
        <p className="mt-6 text-center text-[14px] text-slate">
          {COMBO_DISCOUNT}% off compared with taking the same services separately. Ad budget and GST are extra. Automation prices are
          starting prices.
        </p>
      </div>
    </section>
  );
}

/** Tick services, see the total; a business type fills in a sensible starting mix. */
export function StartupBuilder() {
  const [picked, setPicked] = useState<StartupServiceId[]>(BUSINESS_TYPES[0].services);
  const toggle = (id: StartupServiceId) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const same = (ids: StartupServiceId[]) => ids.length === picked.length && ids.every((id) => picked.includes(id));

  return (
    <section id="build" aria-labelledby="build-heading" className="scroll-mt-24 bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="build-heading"
          eyebrow="Build Your Own"
          title="Need a Different Mix?"
          lead={`Choose your type of business, then add or remove services. The ${COMBO_DISCOUNT}% discount applies to the three ready plans.`}
        />
        <Reveal className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div>
            <div role="group" aria-label="Type of business" className="flex flex-wrap gap-2.5">
              {BUSINESS_TYPES.map((b) => {
                const on = same(b.services);
                return (
                  <button
                    key={b.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(b.services)}
                    className={`rounded-full border px-4 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                      on ? "border-[#fdb905] bg-[#fdb905] text-[#12141c]" : "border-ink/15 bg-surface text-ink hover:border-[#fdb905]"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {STARTUP_SERVICES.map((s) => {
                const on = picked.includes(s.id);
                return (
                  <li key={s.id} className="sm:last:odd:col-span-2">
                    <label
                      className={`flex h-full cursor-pointer gap-3.5 rounded-2xl border p-5 transition-colors focus-within:ring-2 focus-within:ring-ink ${
                        on ? "border-[#fdb905] bg-[#fdb905]/10" : "border-ink/10 bg-surface hover:border-ink/25"
                      }`}
                    >
                      <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="sr-only" />
                      <ServiceIcon id={s.id} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-ink">
                          <ServiceName id={s.id} name={s.name} />
                        </span>
                        <span className="mt-0.5 block text-[14px] text-slate">
                          {s.billing === "monthly" ? `${rupees(s.price)} / month` : `From ${rupees(s.price)} one-time`}
                        </span>
                        <span className="mt-2 block text-[14px] leading-relaxed text-slate">{s.points.join(" · ")}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                          on ? "border-[#fdb905] bg-[#fdb905] text-[#12141c]" : "border-ink/25"
                        }`}
                      >
                        {on && <Check className="h-4 w-4" strokeWidth={3} />}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside
            aria-label="Your plan"
            className="rounded-[28px] bg-[#12141c] p-6 text-white dark:border dark:border-white/10 sm:p-8 lg:sticky lg:top-32"
          >
            <h3 className="text-[20px] font-semibold text-white">Your plan</h3>
            {picked.length ? (
              <>
                <ul className="mt-4 space-y-2.5">
                  {pickServices(picked).map((s) => (
                    <li key={s.id} className="flex justify-between gap-4 text-[15px]">
                      <span className="text-white/85">{s.name}</span>
                      <span className="shrink-0 text-white/60">
                        {rupees(s.price)}
                        {s.billing === "monthly" ? "/mo" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
                <div aria-live="polite" className="mt-5 border-t border-white/15 pt-5">
                  <Total ids={picked} dark />
                </div>
              </>
            ) : (
              <p className="mt-4 text-[15px] text-white/70">Choose at least one service to see the price.</p>
            )}
            <button
              type="button"
              disabled={!picked.length}
              onClick={() => enquire("custom startup plan", picked)}
              className="btn-honey mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              Get This Plan
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="mt-4 text-[13px] text-white/60">Ad budget and GST are extra. We confirm the final price after a short call.</p>
          </aside>
        </Reveal>
      </div>
    </section>
  );
}

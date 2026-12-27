"use client";

import type { MouseEvent } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { stats } from "@/lib/data";
import { HOME_REASONS } from "@/lib/home";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

/* 6. Why Choose BuzingBee: five reasons as a bento grid. The first reason is a large dark
   card, "Focused on Results" a honey card; a soft honey glow follows the cursor. The agency totals sit below. */

// Each card gets the cursor position as CSS vars for its glow
const trackGlow = (e: MouseEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top}px`);
};

export default function WhyBuzingBee() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="why-heading" className="bg-comb/50 py-10 lg:py-12">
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
          viewport={{ once: true, amount: 0.15 }}
          className="mt-8 grid gap-4 lg:mt-10 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HOME_REASONS.map(({ title, description, icon: Icon }, i) => {
            const big = i === 0;
            const honey = i === 4;
            const tone = big
              ? "bg-[#12141c] text-white border-transparent"
              : honey
                ? "bg-[#fdb905] text-[#12141c] border-transparent"
                : "bg-surface text-ink border-ink/10 hover:border-[#fdb905]";
            return (
              <motion.li
                key={title}
                variants={riseItem}
                whileHover={reduce ? undefined : { y: -6 }}
                onMouseMove={trackGlow}
                className={`group relative flex overflow-hidden rounded-3xl border p-5 transition-colors sm:flex-col sm:p-7 ${tone} ${
                  big ? "flex-col sm:col-span-2 lg:row-span-2 lg:p-10" : "gap-4 sm:gap-0"
                }`}
              >
                {/* cursor glow */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: `radial-gradient(260px circle at var(--gx) var(--gy), ${
                      honey ? "rgba(255,255,255,.35)" : "rgba(253,185,5,.22)"
                    }, transparent 70%)`,
                  }}
                />
                {/* big faint number */}
                <span
                  aria-hidden
                  className={`pointer-events-none absolute right-5 top-3 font-bold leading-none tracking-tight ${
                    big ? "text-[120px] text-white/[.06]" : honey ? "hidden text-[72px] text-[#12141c]/10 sm:block" : "hidden text-[72px] text-ink/[.05] sm:block"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>

                {/* desktop only: fills the empty top right of the large card */}
                {big && (
                  <Image
                    src="/assets/home/why-learn-business.webp"
                    alt=""
                    width={1200}
                    height={900}
                    sizes="400px"
                    className="pointer-events-none absolute right-5 top-5 hidden h-auto w-[60%] lg:block"
                  />
                )}

                <span
                  className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 ${
                    big
                      ? "h-16 w-16 bg-[#fdb905] text-[#12141c]"
                      : honey
                        ? "h-12 w-12 bg-[#12141c] text-[#fdb905]"
                        : "h-12 w-12 bg-[#fdb905]/20 text-ink group-hover:bg-[#fdb905] group-hover:text-[#12141c]"
                  }`}
                >
                  <Icon className={big ? "h-8 w-8" : "h-6 w-6"} />
                </span>

                <div className={`relative ${big ? "mt-auto pt-6 sm:pt-10" : "sm:mt-5"}`}>
                  <h3
                    className={`font-semibold ${
                      big ? "text-[24px] leading-tight sm:text-[28px] text-white lg:text-[34px]" : honey ? "text-[19px] text-[#12141c]" : "text-[19px] text-ink"
                    }`}
                  >
                    {title}
                  </h3>
                  <p
                    className={`mt-2 leading-relaxed ${
                      big ? "max-w-[38ch] text-[17px] text-white/70" : honey ? "text-[16px] text-[#12141c]/80" : "text-[16px] text-slate"
                    }`}
                  >
                    {description}
                  </p>
                  {big && (
                    <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#fdb905]" />
                      Strategy before spend
                    </span>
                  )}
                </div>
              </motion.li>
            );
          })}
        </motion.ul>

        {/* agency totals (lib/data.ts) */}
        <dl className="mt-4 grid grid-cols-2 gap-y-5 rounded-3xl border border-ink/10 bg-surface px-4 py-6 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse text-center">
              <dt className="mt-1.5 text-[15px] text-slate">{s.label}</dt>
              <dd className="text-[32px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[40px]">
                {s.value.toLocaleString("en-IN")}
                {s.suffix}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

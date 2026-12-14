"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

export interface HomeCaseStudy {
  id: string;
  title: string;
  slug: string;
  client: string;
  industry: string;
  summary: string;
  image: string;
  category: string;
  metrics: Array<{ label: string; value: string }>;
}

/* Latest case studies (up to three), each linking to its full story. */
// The admin can give several categories ("SEO, Ads, Branding"): the badge shows the first
const firstCategory = (category: string) => category.split(",")[0].trim().replace(/\.$/, "");

export default function HomeCaseStudies({ items }: { items: HomeCaseStudy[] }) {
  const reduce = useReducedMotion();
  // One case study: a wide feature card; two: a centred pair; three: a row
  const single = items.length === 1;
  const grid = single
    ? "mx-auto max-w-[1100px]"
    : items.length === 2
      ? "mx-auto max-w-[960px] grid gap-6 md:grid-cols-2"
      : "grid gap-6 md:grid-cols-2 lg:grid-cols-3";
  return (
    <section aria-labelledby="case-studies-heading" className="bg-paper py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="case-studies-heading"
          eyebrow="Case Studies"
          title="Real businesses, real results"
          lead="How we helped clients grow, step by step: the problem, what we did and the numbers after."
        />

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className={`mt-14 ${grid}`}
        >
          {items.map((cs) => {
            const metric = cs.metrics[0];
            return (
              <motion.li key={cs.id} variants={riseItem}>
                <Link
                  href={`/case-studies/${cs.slug}`}
                  className={`group flex h-full flex-col overflow-hidden ${single ? "lg:flex-row" : ""} rounded-3xl border border-black/[0.08] bg-white transition-shadow duration-300 hover:shadow-[0_20px_50px_-20px_rgba(17,24,39,0.25)]`}
                >
                  <div
                    className={`relative aspect-[16/10] overflow-hidden bg-[#fff6dc] ${single ? "lg:w-[55%] lg:shrink-0 lg:self-center" : ""}`}
                  >
                    {cs.image ? (
                      <img
                        src={cs.image}
                        alt={cs.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[15px] font-semibold text-[#c79100]">
                        {cs.client || "Case study"}
                      </div>
                    )}
                    <span className="absolute left-4 top-4 max-w-[80%] truncate rounded-full bg-white/95 px-3 py-1 text-[13px] font-semibold text-ink shadow-sm">
                      {firstCategory(cs.category)}
                    </span>
                  </div>

                  <div className={`flex flex-1 flex-col p-7 ${single ? "lg:p-10" : ""}`}>
                    {(cs.client || cs.industry) && (
                      <p className="text-[14px] text-slate">{[cs.client, cs.industry].filter(Boolean).join(" · ")}</p>
                    )}
                    <h3 className={`mt-2 ${single ? "text-[21px] lg:text-[28px]" : "text-[21px]"} font-semibold leading-snug tracking-[-0.01em] text-ink`}>{cs.title}</h3>
                    {cs.summary && (
                      <p className={`mt-3 ${single ? "line-clamp-4" : "line-clamp-3"} text-[15px] leading-relaxed text-slate`}>{cs.summary}</p>
                    )}

                    <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                      {metric ? (
                        <div className="flex gap-8">
                          {cs.metrics.slice(0, single ? 3 : 1).map((m) => (
                            <div key={m.label}>
                              <p className="text-[28px] font-bold leading-none tracking-[-0.02em] text-ink">{m.value}</p>
                              <p className="mt-1.5 text-[14px] text-slate">{m.label}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[15px] font-semibold text-ink">Read the story</span>
                      )}
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdb905] text-ink transition-transform duration-300 group-hover:rotate-45">
                        <ArrowUpRight className="h-5 w-5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </motion.ul>

        <div className="mt-12 text-center">
          <Link
            href="/case-studies"
            className="inline-flex items-center gap-2 rounded-full border border-ink px-7 py-3.5 text-[16px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            View all case studies <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

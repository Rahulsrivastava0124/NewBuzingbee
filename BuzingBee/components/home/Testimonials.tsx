"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { testimonials } from "@/lib/data";
import { WRAP, SectionIntro, Reveal } from "./shared";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

/*
 * 12. Testimonials: all quotes are in the HTML; one shows at a time, sliding with Framer Motion. Advances every
 * 7 s, pauses on hover/focus, and never auto-advances for reduced-motion visitors.
 */
export default function Testimonials() {
  const [[index], setState] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  const go = (d: number) =>
    setState(([i]) => [(i + d + testimonials.length) % testimonials.length, d]);

  useEffect(() => {
    if (paused || reduce) return;
    const id = setTimeout(() => go(1), 7000);
    return () => clearTimeout(id);
  }, [index, paused, reduce]);

  return (
    <section aria-labelledby="testimonials-heading" className="bg-comb/50 py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="testimonials-heading"
          eyebrow="Client Testimonials"
          title="What Our Clients Say"
          lead="Feedback from business owners we have worked with on marketing, websites and automation."
        />

        <Reveal className="mx-auto mt-10 max-w-[860px] lg:mt-12">
          <div
            className="relative overflow-hidden rounded-[32px] border border-ink/10 bg-surface p-8 sm:p-12"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            aria-roledescription="carousel"
          >
            <Quote aria-hidden="true" className="absolute right-8 top-8 h-16 w-16 text-[#fdb905]/30" />
            {/* every quote is rendered (so all are in the HTML), stacked in one grid cell;
                only the active one is visible, and the others slide out of the way */}
            <div className="grid" aria-live="polite">
              {testimonials.map((item, i) => {
                const active = i === index;
                return (
                  <motion.figure
                    key={item.id}
                    aria-hidden={!active}
                    initial={false}
                    animate={
                      active
                        ? { opacity: 1, x: 0 }
                        : { opacity: 0, x: reduce ? 0 : i > index ? 60 : -60 }
                    }
                    transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={`col-start-1 row-start-1 ${active ? "" : "pointer-events-none"}`}
                  >
                    <div className="flex gap-1" aria-label={`${item.rating} out of 5 stars`} role="img">
                      {Array.from({ length: item.rating }).map((_, s) => (
                        <Star key={s} aria-hidden="true" className="h-5 w-5 fill-[#fdb905] text-[#fdb905]" />
                      ))}
                    </div>
                    <blockquote className="mt-6 text-[20px] font-medium leading-relaxed text-ink sm:text-[24px]">
                      &ldquo;{item.text}&rdquo;
                    </blockquote>
                    <figcaption className="mt-8 flex items-center gap-4">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#fdb905] font-bold text-[#12141c]">
                        {initials(item.name)}
                      </span>
                      <span>
                        <span className="block font-semibold text-ink">{item.name}</span>
                        <span className="block text-[15px] text-slate">{item.company}</span>
                      </span>
                    </figcaption>
                  </motion.figure>
                );
              })}
            </div>

            <div className="mt-10 flex items-center justify-between">
              <div className="flex gap-2">
                {testimonials.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show testimonial ${i + 1} of ${testimonials.length}`}
                    aria-current={i === index}
                    onClick={() => setState([i, i > index ? 1 : -1])}
                    className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-[#fdb905]" : "w-2.5 bg-ink/20"}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() => go(-1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink/5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => go(1)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-ink/5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

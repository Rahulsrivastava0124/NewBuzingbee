"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { phases } from "@/components/about/Timeline";
import { WRAP, SectionIntro } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 9. How It Works: the four phases from the About page. GSAP draws a honey progress
 * line through the steps as you scroll, and each step's dot fills and its card rises
 * when the line reaches it. Reduced motion: everything shows in its final state.
 */
export default function HowItWorks() {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const steps = gsap.utils.toArray<HTMLElement>(list.querySelectorAll("[data-step]"));
      const tl = gsap.timeline({
        scrollTrigger: { trigger: list, start: "top 75%", end: "bottom 60%", scrub: 0.5 },
      });
      tl.fromTo(list.querySelector("[data-progress]"), { scaleX: 0, scaleY: 0 }, { scaleX: 1, scaleY: 1, ease: "none", duration: steps.length });
      steps.forEach((step, i) => {
        tl.fromTo(
          step.querySelector("[data-dot]"),
          { scale: 0.6, backgroundColor: "rgba(253,185,5,0)" },
          { scale: 1, backgroundColor: "rgba(253,185,5,1)", duration: 0.3 },
          i + 0.1,
        ).fromTo(
          step.querySelector("[data-card]"),
          { opacity: 0.25, y: 24 },
          { opacity: 1, y: 0, duration: 0.6 },
          i + 0.1,
        );
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section aria-labelledby="how-heading" className="bg-paper py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="how-heading"
          eyebrow="How It Works"
          title="From first call to growth, in four clear steps"
          lead="You always know what is being built, why it matters and what happens next."
        />

        <ol ref={listRef} className="relative mt-16 grid gap-10 lg:grid-cols-4 lg:gap-6">
          {/* track + progress: vertical on mobile, horizontal on desktop */}
          <span aria-hidden="true" className="absolute left-[19px] top-0 h-full w-[3px] rounded-full bg-ink/10 lg:left-0 lg:top-[19px] lg:h-[3px] lg:w-full" />
          <span
            data-progress
            aria-hidden="true"
            className="absolute left-[19px] top-0 h-full w-[3px] origin-top rounded-full bg-[#fdb905] lg:left-0 lg:top-[19px] lg:h-[3px] lg:w-full lg:origin-left"
          />
          {phases.map((p) => (
            <li key={p.step} data-step className="relative pl-16 lg:pl-0 lg:pt-16">
              <span
                data-dot
                aria-hidden="true"
                className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#fdb905] bg-[#fdb905] text-[13px] font-bold text-[#12141c]"
              >
                {p.step}
              </span>
              <div data-card className="rounded-2xl border border-ink/10 bg-surface p-6">
                <h3 className="text-[20px] font-semibold text-ink">{p.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-slate">{p.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

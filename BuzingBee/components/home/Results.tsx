"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { stats } from "@/lib/data";
import { WRAP, SectionIntro } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 10. Results & Impact: agency totals (lib/data.ts stats) counted up with GSAP when
 * they scroll into view. Per-client results are left out until there are real ones to show.
 * The final numbers are in the HTML, so crawlers and reduced-motion visitors see them.
 */
export default function Results() {
  const statsRef = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      el.querySelectorAll<HTMLElement>("[data-count]").forEach((node) => {
        const end = Number(node.dataset.count);
        const counter = { v: 0 };
        node.textContent = "0";
        gsap.to(counter, {
          v: end,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 80%", once: true },
          onUpdate: () => {
            node.textContent = Math.round(counter.v).toLocaleString("en-IN");
          },
        });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section aria-labelledby="results-heading" className="bg-[#12141c] py-16 text-white lg:py-20">
      <div className={WRAP}>
        <div className="[&_h2]:!text-white [&_p]:!text-white/70 [&_p:first-child]:!text-white">
          <SectionIntro
            id="results-heading"
            eyebrow="Results & Impact"
            title="Growth you can measure"
            lead="We tie every engagement to business outcomes, not vanity metrics."
          />
        </div>

        <dl ref={statsRef} className="mt-10 grid grid-cols-2 lg:mt-12 gap-px overflow-hidden rounded-3xl bg-white/10 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-[#12141c] px-6 py-10 text-center">
              <dd className="text-[44px] font-bold leading-none tracking-[-0.03em] text-[#fdb905] sm:text-[56px]">
                <span data-count={s.value}>{s.value.toLocaleString("en-IN")}</span>
                {s.suffix}
              </dd>
              <dt className="mt-3 text-[15px] text-white/70">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

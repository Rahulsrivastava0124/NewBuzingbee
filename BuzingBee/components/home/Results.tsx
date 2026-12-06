"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { stats } from "@/lib/data";
import { PROJECTS } from "@/components/ProjectsMarquee";
import { WRAP, SectionIntro, staggerList, riseItem } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 10. Results & Impact: agency totals (lib/data.ts stats) counted up with GSAP when
 * they scroll into view, then each project's headline result from the project data.
 * The final numbers are in the HTML, so crawlers and reduced-motion visitors see them.
 */
export default function Results() {
  const statsRef = useRef<HTMLDListElement>(null);
  const reduce = useReducedMotion();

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
    <section aria-labelledby="results-heading" className="bg-[#12141c] py-20 text-white lg:py-28">
      <div className={WRAP}>
        <div className="[&_h2]:!text-white [&_p]:!text-white/70 [&_p:first-child]:!text-white">
          <SectionIntro
            id="results-heading"
            eyebrow="Results & Impact"
            title="Growth you can measure"
            lead="We tie every engagement to business outcomes, not vanity metrics."
          />
        </div>

        <dl ref={statsRef} className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white/10 lg:grid-cols-4">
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

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-8 grid gap-5 md:grid-cols-3"
        >
          {PROJECTS.map((p) => (
            <motion.li key={p.name} variants={riseItem} className="rounded-2xl border border-white/10 bg-white/[0.04] p-7">
              <p className="text-[15px] text-white/60">
                {p.name} · {p.service}
              </p>
              <div className="mt-5 flex gap-8">
                {p.stats.map((s) => (
                  <div key={s.label}>
                    <p className="text-[30px] font-semibold tracking-[-0.02em] text-white">{s.value}</p>
                    <p className="mt-1 text-[14px] text-white/60">{s.label}</p>
                  </div>
                ))}
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

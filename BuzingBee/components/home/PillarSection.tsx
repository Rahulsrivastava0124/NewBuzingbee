"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Pillar } from "@/lib/home";
import { WRAP, Eyebrow, H2, LEAD, Reveal, staggerList, riseItem } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 5-7. One service pillar: intro on one side, four capability cards on the other.
 * GSAP scrubs the large outlined number and the accent glow with scroll (parallax);
 * Framer Motion staggers the cards in and tilts them on hover.
 */
export default function PillarSection({ pillar, reverse = false }: { pillar: Pillar; reverse?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const scrub = { trigger: el, start: "top bottom", end: "bottom top", scrub: true };
      gsap.fromTo(el.querySelector("[data-number]"), { yPercent: 35 }, { yPercent: -35, ease: "none", scrollTrigger: scrub });
      gsap.fromTo(
        el.querySelector("[data-glow]"),
        { scale: 0.6, opacity: 0.2 },
        { scale: 1.3, opacity: 0.55, ease: "none", scrollTrigger: scrub },
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={pillar.id}
      aria-labelledby={`${pillar.id}-heading`}
      className="relative scroll-mt-4 overflow-hidden bg-paper py-20 lg:py-28"
    >
      <span
        data-glow
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/4 h-[420px] w-[420px] rounded-full blur-[120px] ${
          reverse ? "-right-40" : "-left-40"
        }`}
        style={{ background: pillar.accent, opacity: 0.25 }}
      />
      <div className={`${WRAP} relative grid items-center gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16`}>
        <div className={reverse ? "lg:order-2" : ""}>
          <span
            data-number
            aria-hidden="true"
            className="block select-none text-[96px] font-extrabold leading-none text-transparent sm:text-[140px]"
            style={{ WebkitTextStroke: `2px ${pillar.accent}` }}
          >
            {pillar.number}
          </span>
          <Reveal className="mt-4">
            <Eyebrow align="left">{pillar.label}</Eyebrow>
            <h2 id={`${pillar.id}-heading`} className={`${H2} mt-6 max-w-[20ch]`}>
              {pillar.title}
            </h2>
            <p className={`mt-5 max-w-[50ch] ${LEAD}`}>{pillar.lead}</p>
            {pillar.tagline && <p className="mt-5 text-[18px] font-semibold text-ink">{pillar.tagline}</p>}
            <a href={pillar.ctaHref} className="btn-honey mt-8">
              {pillar.cta}
              <ArrowUpRight className="h-5 w-5" />
            </a>
          </Reveal>
        </div>

        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          className="grid gap-5 sm:grid-cols-2"
        >
          {pillar.items.map(({ title, desc, icon: Icon, color }) => (
            <motion.li
              key={title}
              variants={riseItem}
              whileHover={reduce ? undefined : { y: -6, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="grid grid-cols-[auto_1fr] items-center gap-x-4 rounded-2xl border border-ink/10 bg-surface/90 p-5 shadow-[0_12px_30px_rgba(31,27,18,0.05)] backdrop-blur sm:block sm:p-7"
            >
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ background: `${color}1f`, color }}
              >
                <Icon className="h-6 w-6" />
              </span>
              {/* phones: icon and title share a row; from sm up they stack */}
              <h3 className="text-[19px] font-semibold text-ink sm:mt-5">{title}</h3>
              <p className="col-span-2 mt-3 text-[16px] leading-relaxed text-slate sm:mt-2">{desc}</p>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

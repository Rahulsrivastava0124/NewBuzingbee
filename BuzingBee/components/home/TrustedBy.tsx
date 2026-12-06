"use client";

import { motion, useReducedMotion } from "framer-motion";
import { PROJECTS } from "@/components/ProjectsMarquee";
import { testimonials } from "@/lib/data";
import { WRAP, staggerList, riseItem } from "./shared";

/*
 * 2. Trusted By: the clients named in our projects and testimonials (no logo files
 * exist yet, so they show as wordmarks), then the platforms we build and advertise on.
 */

const CLIENTS = Array.from(
  new Set([...PROJECTS.map((p) => p.name), ...testimonials.map((t) => t.company)]),
);

// logos from svglogos.dev (CC0) unless noted; heights tuned so the marks read at a similar size.
// w/hh: the SVG viewBox size, so the browser reserves the right box before it loads.
// invertDark: black wordmarks; in dark mode invert + hue-rotate(180) flips light/dark but keeps hues
const PLATFORMS = [
  { name: "Google", src: "/brands/google.svg", w: 512, hh: 168, h: "h-7" },
  { name: "Meta", src: "/brands/meta.svg", w: 512, hh: 104, h: "h-6", invertDark: true },
  { name: "Instagram", src: "/brands/instagram.svg", w: 512, hh: 146, h: "h-7", invertDark: true },
  { name: "YouTube", src: "/brands/youtube.svg", w: 512, hh: 116, h: "h-6", invertDark: true },
  { name: "LinkedIn", src: "/brands/linkedin.svg", w: 512, hh: 128, h: "h-6" },
  { name: "Shopify", src: "/brands/shopify.svg", w: 256, hh: 292, h: "h-7", label: true },
  // Hostinger + PhonePe: Simple Icons (CC0); Cashfree: Wikimedia Commons (public domain)
  { name: "Hostinger", src: "/brands/hostinger.svg", w: 24, hh: 24, h: "h-6", label: true },
  { name: "Cashfree", src: "/brands/cashfree.svg", w: 148, hh: 25, h: "h-5", invertDark: true },
  { name: "PhonePe", src: "/brands/phonepe.svg", w: 24, hh: 24, h: "h-6", label: true },
];

export default function TrustedBy() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="trusted-heading" className="bg-paper">
      <div className={`${WRAP} pt-6 pb-10 lg:pt-10`}>
        <h2 id="trusted-heading" className="text-center text-[15px] font-medium text-slate">
          Trusted by growing brands
        </h2>
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4"
        >
          {CLIENTS.map((name) => (
            <motion.li
              key={name}
              variants={riseItem}
              className="text-[20px] font-bold tracking-[-0.02em] text-ink/70 transition-colors hover:text-ink sm:text-[22px]"
            >
              {name}
            </motion.li>
          ))}
        </motion.ul>
      </div>

      {/* full-bleed top/bottom lines; content stays on the page grid */}
      <div className="border-y border-ink/10">
        <div className={`${WRAP} flex flex-col lg:flex-row lg:items-stretch`}>
          <p className="flex shrink-0 items-center pt-6 text-[15px] text-slate lg:py-8 lg:pr-10">
            Platforms we build and grow on
          </p>
          {/* marquee: list rendered twice and slid -50% so the loop is seamless */}
          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="marquee flex h-full w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex" aria-hidden={copy === 1}>
                  {PLATFORMS.map((brand, i) => (
                    <li
                      key={brand.name}
                      className="flex shrink-0 items-center gap-2 border-l border-ink/10 px-8 py-6 lg:py-8 xl:px-10"
                    >
                      <img
                        src={brand.src}
                        alt={`${brand.name} logo`}
                        width={brand.w}
                        height={brand.hh}
                        // the first logo is the page's first content image: don't delay it
                        loading={copy === 0 && i === 0 ? "eager" : "lazy"}
                        decoding="async"
                        className={`${brand.h} w-auto ${
                          "invertDark" in brand ? "dark:invert dark:hue-rotate-180" : ""
                        }`}
                      />
                      {brand.label && (
                        <span aria-hidden="true" className="text-lg font-semibold text-ink">
                          {brand.name}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import type { Pillar } from "@/lib/home";
import { WRAP, Eyebrow, H2, LEAD, Reveal, staggerList, riseItem } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 5-7. One service pillar: intro and illustration side by side (sides swap with `reverse`),
 * then the capability cards below, each with a Contact Us button.
 * GSAP scrubs the large outlined number and the accent glow with scroll (parallax);
 * Framer Motion staggers the cards in and tilts them on hover. On phones the cards are a
 * Swiper row instead (swipe or drag with a mouse, the next card peeks in).
 */

const CARD =
  "rounded-2xl border border-ink/10 bg-surface/90 shadow-[0_12px_30px_rgba(31,27,18,0.05)] backdrop-blur";

// a capability card's content; every card leads to the contact page, the label names the service
function CardBody({ title, desc, icon: Icon, color }: Pillar["items"][number]) {
  return (
    <>
      <span
        className="inline-flex h-12 w-12 items-center justify-center rounded-xl"
        style={{ background: `${color}1f`, color }}
      >
        <Icon className="h-6 w-6" />
      </span>
      {/* phones: icon and title share a row; from sm up they stack */}
      <h3 className="text-[19px] font-semibold text-ink sm:mt-5">{title}</h3>
      <p className="col-span-2 mt-3 self-start text-[16px] leading-relaxed text-slate sm:mb-6 sm:mt-2">{desc}</p>
      {/* the button sits at the bottom of the card: the description row takes the spare height
          on phones, mt-auto does it in the sm+ column */}
      <a
        href="/contact"
        aria-label={`Contact us about ${title}`}
        className="btn-light col-span-2 mt-5 h-10 justify-self-start px-4 text-[14px] font-semibold hover:border-[#fdb905] sm:mt-auto"
      >
        Contact Us
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </>
  );
}
export default function PillarSection({ pillar, reverse = false }: { pillar: Pillar; reverse?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const scrub = { trigger: el, start: "top bottom", end: "bottom top", scrub: true };
      // the number only drifts up, away from the label under it (moving down it ran into the label)
      gsap.fromTo(el.querySelector("[data-number]"), { yPercent: 0 }, { yPercent: -30, ease: "none", scrollTrigger: scrub });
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
      className="relative scroll-mt-4 overflow-hidden bg-paper py-10 lg:py-12"
    >
      <span
        data-glow
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/4 h-[420px] w-[420px] rounded-full blur-[120px] ${
          reverse ? "-right-40" : "-left-40"
        }`}
        style={{ background: pillar.accent, opacity: 0.25 }}
      />
      <div className={`${WRAP} relative`}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className={reverse ? "lg:order-2" : ""}>
            <span
              data-number
              aria-hidden="true"
              className="block select-none text-[96px] font-extrabold leading-none text-transparent sm:text-[140px]"
              style={{ WebkitTextStroke: `2px ${pillar.accent}` }}
            >
              {pillar.number}
            </span>
            <Reveal className="mt-6">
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

          <Reveal className={reverse ? "lg:order-1" : ""}>
            <img
              src={pillar.image}
              // an 800px copy sits next to each illustration for phones and the half-width desktop column
              srcSet={`${pillar.image.replace(/\.webp$/, "-800.webp")} 800w, ${pillar.image} 1448w`}
              sizes="(min-width: 1024px) 600px, 100vw"
              alt={pillar.imageAlt}
              width={1448}
              height={1086}
              loading="lazy"
              decoding="async"
              className="img-fade aspect-[4/3] w-full rounded-[28px] object-cover shadow-[0_20px_50px_rgba(31,27,18,0.08)]"
            />
          </Reveal>
        </div>

        {/* phones: one swipeable row */}
        <div className="-mx-4 mt-8 sm:hidden">
          <Swiper
            wrapperTag="ul"
            aria-label={`${pillar.label}: services`}
            slidesPerView={1.15}
            spaceBetween={16}
            slidesOffsetBefore={16}
            slidesOffsetAfter={16}
            grabCursor
          >
            {pillar.items.map((item) => (
              <SwiperSlide
                key={item.title}
                tag="li"
                className={`!grid !h-auto grid-cols-[auto_1fr] grid-rows-[auto_1fr_auto] items-center gap-x-4 p-5 ${CARD}`}
              >
                <CardBody {...item} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* from sm up: a grid */}
        <motion.ul
          variants={staggerList}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          aria-label={`${pillar.label}: services`}
          className="mt-8 hidden grid-cols-2 gap-5 sm:grid lg:mt-10 lg:grid-cols-4"
        >
          {pillar.items.map((item) => (
            <motion.li
              key={item.title}
              variants={riseItem}
              whileHover={reduce ? undefined : { y: -6, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className={`flex flex-col items-start p-7 ${CARD}`}
            >
              <CardBody {...item} />
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

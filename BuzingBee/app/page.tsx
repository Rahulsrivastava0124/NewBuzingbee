"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Target, ArrowUpRight, PlayCircle, Layers, BarChart3, Headphones } from "lucide-react";
import HeroStories from "@/components/HeroStories";
import RibbonText, { type Ribbon } from "@/components/RibbonText";
import ScrollRevealText, { type RevealWord } from "@/components/ScrollRevealText";
import MissionSection from "@/components/MissionSection";
import TrustedBy from "@/components/home/TrustedBy";
import WhatWeDo from "@/components/home/WhatWeDo";
import WhyBuzingBee from "@/components/home/WhyBuzingBee";
import PillarSection from "@/components/home/PillarSection";
import SelectedWork from "@/components/home/SelectedWork";
import HowItWorks from "@/components/home/HowItWorks";
import Results from "@/components/home/Results";
import Industries from "@/components/home/Industries";
import Testimonials from "@/components/home/Testimonials";
import PricingPreview from "@/components/home/PricingPreview";
import HomeFAQ from "@/components/home/HomeFAQ";
import BookCall from "@/components/home/BookCall";
import FinalCTA from "@/components/home/FinalCTA";
import { PILLARS } from "@/lib/home";
import { Highlighter } from "@/components/ui/highlighter";
import { RollingText } from "@/components/animate-ui/primitives/texts/rolling";
import { openAuditPopup } from "@/lib/audit-popup";

const BTN_HONEY = "btn-honey";

// one honey ribbon waving across the section
// "About us" paragraph that fills in on scroll; two words carry pop-up tags
const ABOUT_TEXT =
  "We believe growth needs focus. That’s why we keep our team tight and our involvement high, so every brand gets our full attention. We build marketing, automation and websites that turn attention into revenue.";
const ABOUT_TAGS: Record<number, { tag: string; tilt: number }> = {
  8: { tag: "Professional overthinkers", tilt: -3 },
  15: { tag: "Nerding out on growth", tilt: 3 },
};
const ABOUT_WORDS: RevealWord[] = ABOUT_TEXT.split(" ").map((text, i) => ({ text, ...ABOUT_TAGS[i] }));

const RIBBONS: Ribbon[] = [
  {
    text: "AI AUTOMATION  •  PERFORMANCE MARKETING  •  WEB DEVELOPMENT  •  SEO",
    bg: "#fdb905",
    fg: "#141414",
    y: 0.5,
    amplitude: 36,
    frequency: 1.1,
    width: 84,
    speed: 80,
    direction: "left",
  },
];

// agency services cycled in the hero headline ("Performance <service>")
const HERO_SERVICES = [
  "Marketing",
  "SEO",
  "Google Ads",
  "Meta Ads",
  "Social Media",
  "Websites",
  "Mobile Apps",
  "E-commerce",
  "AI Chatbots",
  "AI Automation",
  "GEO & AEO",
  "Local SEO",
];

// hero word gradient: violet → purple → pink
const WORD_GRADIENT = ["#6d3df2", "#9b3ff0", "#e0349a"];

function gradientAt(t: number) {
  const seg = Math.min(Math.floor(t * (WORD_GRADIENT.length - 1)), WORD_GRADIENT.length - 2);
  const local = t * (WORD_GRADIENT.length - 1) - seg;
  const [a, b] = [WORD_GRADIENT[seg], WORD_GRADIENT[seg + 1]].map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * local)).join(",")})`;
}

// a gradient can't clip across 3D-flipping letters, so each letter gets its own slice
const letterGradient = (i: number, total: number): React.CSSProperties => ({
  backgroundImage: `linear-gradient(90deg, ${gradientAt(i / total)}, ${gradientAt((i + 1) / total)})`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

// rolls each service in (Animate UI Rolling Text), holds, then moves to the next
function RollingWord({ words }: { words: string[] }) {
  const [index, setIndex] = useState(0);
  const word = words[index];
  // reserve the longest word's width so the line never reflows between words
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a));

  useEffect(() => {
    // roll-in takes ~0.1s per letter + 0.8s, then hold for 2s
    const id = setTimeout(
      () => setIndex((i) => (i + 1) % words.length),
      word.length * 100 + 800 + 2000,
    );
    return () => clearTimeout(id);
  }, [word, words.length]);

  return (
    <span className="relative inline-block">
      <span aria-hidden="true" className="invisible">
        {longest}
      </span>
      <span aria-hidden="true" className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap lg:left-0 lg:translate-x-0">
        <RollingText key={index} text={word} charStyle={letterGradient} />
      </span>
      {/* squiggle sized to the current word, redrawn for each new one */}
      <span aria-hidden="true" className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap lg:left-0 lg:translate-x-0">
        <span className="invisible">{word}</span>
        <motion.svg
          key={index}
          viewBox="0 0 260 24"
          preserveAspectRatio="none"
          className="absolute left-0 -bottom-5 h-[0.4em] w-full"
          fill="none"
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <path
            d="M4 18 C 50 6, 90 4, 120 10 C 140 14, 110 22, 135 16 C 170 8, 220 6, 256 12"
            stroke="#fdb905"
            strokeWidth="4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
      </span>
    </span>
  );
}

export default function HomePage() {
  return (
    <>
      {/* ══════════════════════════════════════════
          1. HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-paper font-jakarta lg:min-h-screen">
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 pt-28 md:pt-36 lg:pt-40 pb-16 lg:pb-20 grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-6 items-center">
          {/* centred on phones/tablets, left-aligned beside the animation on desktop */}
          <div className="text-center lg:text-left">
            {/* who and where, stated before the headline */}
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink/60 sm:text-sm">
              Digital marketing agency in Dhanbad, Jharkhand
            </p>
            {/* static H1: the crawled heading and the visible heading say the same thing */}
            <h1 className="mt-4 font-jakarta text-[30px] sm:text-[40px] xl:text-[46px] leading-[1.15] tracking-[-0.02em] text-ink">
              <span className="block font-medium">Grow Your Business with</span>{" "}
              <span className="block font-extrabold">Digital Marketing, SEO &amp; AI Automation</span>
            </h1>
            {/* decorative rotating services line, kept outside the H1 */}
            <div aria-hidden="true" className="relative mt-5 font-jakarta text-[24px] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[32px] xl:text-[36px]">
              {/* hand-drawn honey marker (Magic UI Highlighter); text stays dark on yellow */}
              <span className="mr-1 text-[#12141c]">
                <Highlighter action="highlight" color="#fdb905" padding={6} animationDuration={900}>
                  Performance
                </Highlighter>
              </span>{" "}
              <RollingWord words={HERO_SERVICES} />
            </div>

            <p className="mt-10 max-w-[620px] text-lg xl:text-[20px] leading-relaxed text-ink/75">
              We help brands build a strong digital presence, generate quality
              leads, and accelerate growth with smart marketing strategies,
              creative content, and AI-driven solutions.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:justify-start">
              <button type="button" onClick={() => openAuditPopup()} className={BTN_HONEY}>
                Let&apos;s Grow Together
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <a href="/services" className="btn-light">
                <PlayCircle className="w-5 h-5" />
                Explore Services
              </a>
            </div>

            <div className="mt-14 grid grid-cols-2 justify-items-center gap-y-6 text-left sm:flex sm:flex-nowrap sm:justify-center lg:justify-start">
              {[
                { icon: Target, line1: "Strategy", line2: "That Works" },
                { icon: Layers, line1: "Creative", line2: "That Connects" },
                { icon: BarChart3, line1: "AI-Powered", line2: "Growth" },
                { icon: Headphones, line1: "Dedicated", line2: "Support" },
              ].map(({ icon: Icon, line1, line2 }, i) => (
                <div
                  key={line1}
                  className={`flex items-center gap-2.5 pr-4 2xl:pr-7 ${
                    i > 0 ? "sm:border-l sm:border-ink/15 sm:pl-4 2xl:pl-7" : ""
                  }`}
                >
                  <Icon className="w-6 h-6 2xl:w-7 2xl:h-7 shrink-0 text-[#fdb905]" strokeWidth={2} />
                  <span className="text-[14px] 2xl:text-[16px] font-medium leading-snug whitespace-nowrap text-ink/85">
                    {line1}
                    <br />
                    {line2}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <HeroStories />
        </div>
      </section>

      {/* 2. Trusted by: client names + platforms marquee */}
      <TrustedBy />

      {/* 3. What we do: the three service pillars */}
      <WhatWeDo />

      {/* services on a waving ribbon */}
      <section aria-label="What we offer" className="bg-paper">
        <RibbonText className="h-[130px] sm:h-[210px]" ribbons={RIBBONS} />
      </section>

      {/* "About us" paragraph that fills in on scroll */}
      <section aria-label="About us" className="bg-paper">
        <ScrollRevealText words={ABOUT_WORDS} />
      </section>

      {/* 4. Why BuzingBee */}
      <WhyBuzingBee />

      {/* Mission & vision: statement scrubbed in with GSAP, pillars and vision via Framer Motion */}
      <MissionSection />

      {/* 5-7. AI & Automation, Commerce & Digital Experiences, Marketing & Growth */}
      {PILLARS.map((pillar, i) => (
        <PillarSection key={pillar.id} pillar={pillar} reverse={i % 2 === 1} />
      ))}

      {/* 8. Selected work */}
      <SelectedWork />

      {/* 9. How it works */}
      <HowItWorks />

      {/* 10. Results & impact */}
      <Results />

      {/* 11. Industries we serve */}
      <Industries />

      {/* 12. Testimonials */}
      <Testimonials />

      {/* 13. Pricing / engagement */}
      <PricingPreview />

      {/* Book a call: pick a date and time, then the free-audit form */}
      <BookCall />

      {/* 14. FAQ */}
      <HomeFAQ />

      {/* 15. Final CTA (footer comes from the root layout) */}
      <FinalCTA />
    </>
  );
}

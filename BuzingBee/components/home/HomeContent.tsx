"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { TrendingUp, ArrowUpRight, PlayCircle, BarChart3, Sparkles, MapPin } from "lucide-react";
import HeroStories from "@/components/HeroStories";
import RibbonText, { type Ribbon } from "@/components/RibbonText";
import ScrollRevealText, { type RevealWord } from "@/components/ScrollRevealText";
import MissionSection from "@/components/MissionSection";
import TrustedBy, { Platforms } from "@/components/home/TrustedBy";
import WhatWeDo from "@/components/home/WhatWeDo";
import WhyBuzingBee from "@/components/home/WhyBuzingBee";
import PillarSection from "@/components/home/PillarSection";
import HowItWorks from "@/components/home/HowItWorks";
import Results from "@/components/home/Results";
import Industries from "@/components/home/Industries";
import Testimonials from "@/components/home/Testimonials";
import PricingPreview from "@/components/home/PricingPreview";
import HomeFAQ from "@/components/home/HomeFAQ";
import BookCall from "@/components/home/BookCall";
import FinalCTA from "@/components/home/FinalCTA";
import HomeAbout from "@/components/home/HomeAbout";
import { PILLARS } from "@/lib/home";
import { RollingText } from "@/components/animate-ui/primitives/texts/rolling";
import { openAuditPopup } from "@/lib/audit-popup";

const BTN_HONEY = "btn-honey";

// one honey ribbon waving across the section
// brand statement that fills in on scroll; two words carry pop-up tags
const ABOUT_TEXT =
  "Trends come and go. We plan marketing around your customers and your numbers, so the ads, content and website you pay for keep bringing in business.";
const ABOUT_TAGS: Record<number, { tag: string; tilt: number }> = {
  6: { tag: "Professional overthinkers", tilt: -3 },
  12: { tag: "Nerding out on growth", tilt: 3 },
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

// services cycled in the hero line ("Grow with <service>")
const HERO_SERVICES = [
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

// The whole homepage; app/page.tsx (a server page) passes in the parts it
// fetches on the server, like the latest case studies.
export default function HomeContent({ caseStudies, blog }: { caseStudies?: ReactNode; blog?: ReactNode }) {
  return (
    <>
      {/* ══════════════════════════════════════════
          1. HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-paper font-jakarta lg:min-h-screen">
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 pt-28 md:pt-36 lg:pt-40 pb-16 lg:pb-20 grid lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-6 items-center">
          {/* centred on phones/tablets, left-aligned beside the animation on desktop */}
          <div className="text-center lg:text-left">
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ink/60 sm:text-[14px]">
              SEO · Ads · Websites · Automation
            </p>
            {/* one heading: the H1 (the primary keyword, one line on desktop) and the rotating services line
                at the same size under it, kept outside the H1 so the crawled heading is just the keyword */}
            <div className="mt-4 font-jakarta text-[30px] font-extrabold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[40px] lg:text-[36px] xl:text-[42px] 2xl:text-[46px]">
              <h1 className="lg:whitespace-nowrap">Digital Marketing Agency in India</h1>
              <div aria-hidden="true" className="relative mt-2">
                {/* honey marker sized to the word (sweeps in from the left); text stays dark on yellow */}
                <span className="relative mr-1 inline-block px-2 text-[#12141c]">
                  <motion.span
                    className="absolute inset-x-0 inset-y-[0.08em] origin-left -rotate-1 rounded-md bg-[#fdb905]"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <span className="relative">Grow with</span>
                </span>{" "}
                <RollingWord words={HERO_SERVICES} />
              </div>
            </div>

            <p className="mt-10 max-w-[620px] text-lg xl:text-[20px] leading-relaxed text-ink/75">
              BuzingBee helps businesses across India get more customers online. We run SEO, Google and Meta ads,
              build websites and set up AI automation, and we report on the enquiries and sales it brings in.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:justify-start">
              <button type="button" onClick={() => openAuditPopup()} className={BTN_HONEY}>
                Get a Free Growth Audit
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <a href="/services" className="btn-light">
                <PlayCircle className="w-5 h-5" />
                Explore Our Services
              </a>
            </div>

            <div className="mt-14 grid grid-cols-2 justify-items-center gap-y-6 text-left sm:flex sm:flex-nowrap sm:justify-center lg:justify-start">
              {[
                { icon: TrendingUp, line1: "Plans Built", line2: "on Your Goals" },
                { icon: BarChart3, line1: "Clear Monthly", line2: "Reports" },
                { icon: Sparkles, line1: "AI Chatbots &", line2: "Automation" },
                { icon: MapPin, line1: "Clients", line2: "Across India" },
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

      {/* Trusted by: client names as a marquee row */}
      <TrustedBy />

      {/* 3. About BuzingBee */}
      <HomeAbout />

      {/* 4. Core services: the three service pillars */}
      <WhatWeDo />

      {/* platforms we build and grow on, as a marquee row */}
      <Platforms />

      {/* services on a waving ribbon */}
      <section aria-label="What we offer" className="bg-paper">
        <RibbonText className="h-[130px] sm:h-[210px]" ribbons={RIBBONS} />
      </section>

      {/* 5. Brand statement that fills in on scroll */}
      <section aria-label="Our approach" className="bg-paper">
        <ScrollRevealText words={ABOUT_WORDS} />
        <p className="mx-auto max-w-[60ch] px-4 pb-16 text-center text-[17px] leading-relaxed text-slate sm:text-[19px]">
          Put simply: we find the people most likely to buy from you, and reach them where they already spend time online.
        </p>
      </section>

      {/* 4. Why BuzingBee */}
      <WhyBuzingBee />

      {/* Mission & vision: statement scrubbed in with GSAP, pillars and vision via Framer Motion */}
      <MissionSection />

      {/* 5-7. AI & Automation, Commerce & Digital Experiences, Marketing & Growth */}
      {PILLARS.map((pillar, i) => (
        <PillarSection key={pillar.id} pillar={pillar} reverse={i % 2 === 1} />
      ))}

      {/* 9. How it works */}
      <HowItWorks />

      {/* 10. Results & impact */}
      <Results />

      {/* Latest case studies (from the admin panel) */}
      {caseStudies}

      {/* 11. Industries we serve */}
      <Industries />

      {/* 12. Testimonials */}
      <Testimonials />

      {/* 13. Pricing / engagement */}
      <PricingPreview />

      {/* Blog & insights (latest posts, from the server page) */}
      {blog}

      {/* Book a call: pick a date and time, then the free-audit form */}
      <BookCall />

      {/* 14. FAQ */}
      <HomeFAQ />

      {/* 15. Final CTA (footer comes from the root layout) */}
      <FinalCTA />
    </>
  );
}

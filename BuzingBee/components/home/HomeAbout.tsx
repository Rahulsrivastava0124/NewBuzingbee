"use client";

import { ArrowUpRight } from "lucide-react";
import { HOME_ABOUT } from "@/lib/home";
import { WRAP, Eyebrow, LEAD, Reveal } from "./shared";

/* 3. About BuzingBee: centred label on top, then the team picture on the left and the heading and story on the right. */
export default function HomeAbout() {
  return (
    <section aria-labelledby="about-heading" className="bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <Reveal>
          <Eyebrow>About BuzingBee</Eyebrow>
        </Reveal>

        <div className="mt-8 grid items-center gap-10 lg:mt-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <img
              src="/assets/home/about-team.webp"
              srcSet="/assets/home/about-team-800.webp 800w, /assets/home/about-team.webp 1448w"
              sizes="(min-width: 1024px) 600px, 100vw"
              alt="BuzingBee team planning ads, SEO, social media and automation together for a client's growth"
              width={1448}
              height={1086}
              loading="lazy"
              decoding="async"
              className="img-fade aspect-[4/3] w-full rounded-2xl object-cover shadow-lg"
            />
          </Reveal>
          <Reveal delay={0.1}>
            {/* smaller than the other section headings, so it reads as an intro to the text below */}
            <h2
              id="about-heading"
              className="max-w-[28ch] text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-ink sm:text-[24px] lg:text-[26px]"
            >
              {HOME_ABOUT.title}
            </h2>
            <div className="mt-6 space-y-4">
              {HOME_ABOUT.paragraphs.map((p) => (
                <p key={p} className={LEAD}>
                  {p}
                </p>
              ))}
            </div>
            <p className="mt-6 border-l-4 border-[#fdb905] pl-4 text-[19px] font-semibold text-ink">{HOME_ABOUT.closing}</p>
            <a href="/about" className="btn-honey mt-8">
              Discover BuzingBee
              <ArrowUpRight className="h-5 w-5" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

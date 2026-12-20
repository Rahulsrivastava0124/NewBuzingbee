"use client";

import { ArrowUpRight } from "lucide-react";
import { HOME_ABOUT } from "@/lib/home";
import { WRAP, Eyebrow, H2, LEAD, Reveal } from "./shared";

/* 3. About BuzingBee: who we are, heading on one side and the story on the other. */
export default function HomeAbout() {
  return (
    <section aria-labelledby="about-heading" className="bg-paper py-20 lg:py-28">
      <div className={`${WRAP} grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16`}>
        <Reveal>
          <Eyebrow align="left">About BuzingBee</Eyebrow>
          <h2 id="about-heading" className={`${H2} mt-6 max-w-[20ch]`}>
            {HOME_ABOUT.title}
          </h2>
          <img
            src="/assets/home/about-team.webp"
            alt="BuzingBee team planning ads, SEO, social media and automation together for a client's growth"
            width={1448}
            height={1086}
            loading="lazy"
            decoding="async"
            className="mt-8 aspect-[4/3] w-full rounded-2xl object-cover shadow-lg"
          />
        </Reveal>
        <Reveal delay={0.1}>
          <div className="space-y-4">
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
    </section>
  );
}

"use client";

import GradientTitle from "@/components/GradientTitle";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import AuditButton from "@/components/AuditButton";
import { WRAP, LEAD } from "@/components/home/shared";
import { ABOUT_HERO } from "@/lib/about";

/* About page header: the team picture on the left and the heading and story on the
   right, with four highlights in a row below. */
export default function AboutHero() {
  return (
    <section aria-labelledby="about-heading" className="relative overflow-hidden pb-8 pt-28 md:pb-12 md:pt-36">
      <div className="absolute -top-10 left-0 w-72 h-72 rounded-full bg-accent/10 blur-[120px]" />
      <div className="absolute top-24 right-0 w-80 h-80 rounded-full bg-accent/10 blur-[140px]" />
      <div className={`${WRAP} relative z-10`}>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <img
            src="/assets/home/about-team.webp"
            srcSet="/assets/home/about-team-800.webp 800w, /assets/home/about-team.webp 1448w"
            sizes="(min-width: 1024px) 600px, 100vw"
            alt="BuzingBee team planning ads, SEO, social media and automation together for a client's growth"
            width={1448}
            height={1086}
            fetchPriority="high"
            className="img-fade aspect-[4/3] w-full rounded-2xl object-cover"
          />
          <div>
            <h1
              id="about-heading"
              className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[34px] xl:text-[38px]"
            >
              <GradientTitle>{ABOUT_HERO.title}</GradientTitle>
            </h1>
            <div className="mt-5 space-y-4">
              {ABOUT_HERO.paragraphs.map((p) => (
                <p key={p} className={LEAD}>
                  {p}
                </p>
              ))}
            </div>
            <p className="mt-6 border-l-4 border-[#fdb905] pl-4 text-[19px] font-semibold text-ink">{ABOUT_HERO.closing}</p>
            <div className="mt-7 flex flex-col gap-4 sm:flex-row">
              <AuditButton className="btn-primary gap-2">
                <ArrowRight className="w-4 h-4" />
              </AuditButton>
              <Link href="/portfolio" className="btn-outline gap-2">
                See Our Work
              </Link>
            </div>
          </div>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ABOUT_HERO.highlights.map((h) => (
            <li
              key={h}
              className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-4 text-[15px] font-semibold text-textHeading lg:justify-center"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              {h}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

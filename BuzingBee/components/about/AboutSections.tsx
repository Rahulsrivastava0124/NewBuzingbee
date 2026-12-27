"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import GradientTitle from "@/components/GradientTitle";
import IconTile from "@/components/IconTile";
import SectionHeading from "@/components/SectionHeading";
import { WRAP } from "@/components/home/shared";
import { ABOUT_AI, ABOUT_SERVICES, ABOUT_STEPS, CORE_VALUES, MISSION_VISION, TEAM } from "@/lib/about";

const SECTION = "py-10 lg:py-14";
const CARD = "group rounded-[24px] border border-border bg-card p-6";
const CARD_TITLE = "text-lg font-semibold text-textHeading";
const CARD_TEXT = "mt-2 text-[15px] leading-relaxed text-textBody";

export function MissionVision() {
  return (
    <section aria-label="Our mission and vision" className={`${SECTION} bg-bgSection`}>
      <div className={`${WRAP} grid gap-6 md:grid-cols-2`}>
        {MISSION_VISION.map(({ title, desc, ...icon }) => (
          <div key={title} className={`${CARD} md:p-9`}>
            <div className="flex items-center gap-4">
              <IconTile {...icon} />
              <h2 className="heading-sub">
                <GradientTitle>{title}</GradientTitle>
              </h2>
            </div>
            <p className="mt-4 text-[17px] leading-relaxed text-textBody">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CoreValues() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <SectionHeading title="What We Stand For" subtitle="Six simple rules behind every plan we make and every client we work with." />
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {CORE_VALUES.map(({ title, desc, ...icon }) => (
            <div key={title} className={`${CARD} flex gap-4`}>
              <IconTile {...icon} />
              <div>
                <h3 className={CARD_TITLE}>{title}</h3>
                <p className={CARD_TEXT}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CoreTeam() {
  return (
    <section className={`${SECTION} bg-bgSection`}>
      <div className={WRAP}>
        <SectionHeading title="Meet Our Core Team" subtitle="Different skills, one shared goal: helping your business grow." />
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {TEAM.map(({ name, role, desc, photo }) => (
            <li key={name} className={`${CARD} text-center`}>
              {photo ? (
                <img
                  src={photo}
                  alt={`${name}, ${role} at BuzingBee`}
                  width={320}
                  height={320}
                  loading="lazy"
                  className="mx-auto h-28 w-28 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#fdb905] to-[#ffd76a] text-[34px] font-bold text-[#12141c]"
                >
                  {name.split(" ").map((w) => w[0]).join("")}
                </span>
              )}
              <h3 className={`mt-5 ${CARD_TITLE}`}>{name}</h3>
              <p className="mt-1 text-[14px] font-semibold text-[#6d3df2] dark:text-[#a78bfa]">{role}</p>
              <p className={CARD_TEXT}>{desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AboutServices() {
  return (
    <section className={SECTION}>
      <div className={WRAP}>
        <SectionHeading title="What We Do" subtitle="Marketing, creative work and technology that support each other." />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ABOUT_SERVICES.map(({ title, desc, href, ...icon }) => (
            <li key={title}>
              <Link href={href} className={`${CARD} block h-full transition-colors hover:border-accent`}>
                <span className="flex items-start justify-between">
                  <IconTile {...icon} />
                  <ArrowUpRight className="h-4 w-4 text-textMuted transition-colors group-hover:text-accent" aria-hidden="true" />
                </span>
                <h3 className={`mt-4 ${CARD_TITLE}`}>{title}</h3>
                <p className={CARD_TEXT}>{desc}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HowWeWork() {
  return (
    <section className={`${SECTION} pt-0 lg:pt-0`}>
      <div className={WRAP}>
        <SectionHeading title="How We Work" subtitle="Four clear steps, so you always know what is happening and why." />
        <ol className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {ABOUT_STEPS.map(({ title, desc }, i) => (
            <li key={title} className={`${CARD} relative`}>
              <span className="text-sm font-bold tracking-[0.2em] text-accent">0{i + 1}</span>
              <h3 className={`mt-3 ${CARD_TITLE}`}>{title}</h3>
              <p className={CARD_TEXT}>{desc}</p>
              {i < ABOUT_STEPS.length - 1 && (
                <span aria-hidden="true" className="absolute -right-6 top-9 hidden h-[2px] w-6 bg-accent/40 lg:block" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function HowWeUseAI() {
  return (
    <section aria-labelledby="ai-heading" className={`${SECTION} pt-0 lg:pt-0`}>
      <div className={WRAP}>
        <div className="rounded-[28px] border border-white/10 bg-[#12141c] p-6 text-white sm:p-9 lg:p-12">
          <h2 id="ai-heading" className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[36px]">
            <GradientTitle on="dark">{ABOUT_AI.title}</GradientTitle>
          </h2>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-white/75">{ABOUT_AI.lead}</p>
          <ul className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
            {ABOUT_AI.points.map(({ title, desc }) => (
              <li key={title} className="border-t-2 border-[#fdb905] pt-4">
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/75">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

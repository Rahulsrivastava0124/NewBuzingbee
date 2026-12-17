"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CaseStudyCard from "@/components/CaseStudyCard";
import { HOME_PROJECTS } from "@/lib/home";
import { WRAP, SectionIntro } from "./shared";

export interface HomeCaseStudy {
  id: string;
  title: string;
  slug: string;
  client: string;
  industry: string;
  summary: string;
  image: string;
  category: string;
  metrics: Array<{ label: string; value: string }>;
}

/* 13. Portfolio & case studies: latest case studies (up to three) as the Case Studies page cards, then named projects. */
export default function HomeCaseStudies({ items = [] }: { items?: HomeCaseStudy[] }) {
  return (
    <section aria-labelledby="case-studies-heading" className="bg-paper py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="case-studies-heading"
          eyebrow="Portfolio & Case Studies"
          title="Our Work and Case Studies"
          lead="Marketing, website and branding projects for businesses in different industries: what they needed, what we did and how it went."
        />

        {/* Centred, so one or two cards don't sit at the left of a three-column row */}
        {items.length > 0 && (
        <div className="mt-14 flex flex-wrap justify-center gap-6 md:gap-8">
          {items.map((cs, i) => (
            <div key={cs.id} className="w-full md:w-[calc(50%-16px)] lg:w-[calc(33.333%-22px)]">
              <CaseStudyCard {...cs} index={i} />
            </div>
          ))}
        </div>
        )}

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_PROJECTS.map((p) => (
            <li key={p.name} className="rounded-2xl border border-ink/10 bg-surface p-6">
              <h3 className="text-[18px] font-semibold text-ink">{p.name}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate">{p.desc}</p>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-center">
          <Link href="/portfolio" className="btn-honey">
            View Our Portfolio <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/case-studies"
            className="inline-flex items-center gap-2 rounded-full border border-ink px-7 py-3.5 text-[16px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            View all case studies <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

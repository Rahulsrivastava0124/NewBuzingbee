"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CaseStudyCard from "@/components/CaseStudyCard";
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

/*
 * Case studies: the latest three from the admin panel, then a link to all of them.
 * Not rendered when there are none yet (the websites we built have their own section, HomePortfolio).
 */
export default function HomeCaseStudies({ items = [] }: { items?: HomeCaseStudy[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="case-studies-heading" className="bg-paper py-16 lg:py-20">
      <div className={WRAP}>
        <SectionIntro
          id="case-studies-heading"
          eyebrow="Case Studies"
          title="Results We Delivered for Clients"
          lead="Marketing, website and branding projects for businesses in different industries: what they needed, what we did and how it went."
        />

        {/* Centred, so one or two cards don't sit at the left of a three-column row */}
        <div className="mt-10 flex flex-wrap justify-center gap-6 md:gap-8 lg:mt-12">
          {items.map((cs, i) => (
            <div key={cs.id} className="w-full md:w-[calc(50%-16px)] lg:w-[calc(33.333%-22px)]">
              <CaseStudyCard {...cs} index={i} />
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-center">
          <Link href="/case-studies" className="btn-honey">
            View All Case Studies <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

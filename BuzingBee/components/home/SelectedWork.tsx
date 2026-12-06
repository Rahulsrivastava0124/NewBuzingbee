"use client";

import { ArrowUpRight } from "lucide-react";
import ProjectsMarquee from "@/components/ProjectsMarquee";
import { WRAP, SectionIntro, Reveal } from "./shared";

/* 8. Selected Work: the project marquee plus a link to the full portfolio. */
export default function SelectedWork() {
  return (
    <section id="work" aria-labelledby="work-heading" className="scroll-mt-4 bg-comb/50 py-20 lg:py-28">
      <div className={WRAP}>
        <SectionIntro
          id="work-heading"
          eyebrow="Selected Work"
          title="Recent projects"
          lead="A few brands we've helped grow, and the numbers that moved."
        />
      </div>
      <div className="mt-12">
        <ProjectsMarquee />
      </div>
      <Reveal className="mt-12 text-center">
        <a href="/portfolio" className="btn-light">
          View our portfolio
          <ArrowUpRight className="h-5 w-5" />
        </a>
      </Reveal>
    </section>
  );
}

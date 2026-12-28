"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { WORK_SITES, type WorkSite } from "@/lib/home";
import { WRAP, SectionIntro } from "./shared";

// One live website: a screenshot of its home page, then its name and sector; opens the site in a new tab.
// `repeat`: the copy that makes the loop seamless, kept away from screen readers and the keyboard but still clickable.
function SiteCard({ site, repeat = false }: { site: WorkSite; repeat?: boolean }) {
  return (
    <li aria-hidden={repeat || undefined} className="w-[260px] shrink-0 sm:w-[300px]">
      <a
        href={site.url}
        tabIndex={repeat ? -1 : undefined}
        target="_blank"
        rel="noopener noreferrer"
        className="group block overflow-hidden rounded-2xl border border-ink/10 bg-surface shadow-[0_12px_30px_rgba(31,27,18,0.06)] transition-shadow hover:shadow-[0_18px_40px_rgba(31,27,18,0.12)]"
      >
        <span className="block aspect-[4/5] overflow-hidden bg-ink/5">
          <img
            src={site.image}
            alt={`${site.name} website home page`}
            width={720}
            height={900}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </span>
        <span className="flex items-center justify-between gap-3 border-t border-ink/10 px-5 py-4">
          <span className="min-w-0">
            <span className="block truncate text-[16px] font-semibold text-ink">{site.name}</span>
            <span className="mt-1 block truncate text-[12px] uppercase tracking-[0.08em] text-slate">{site.detail}</span>
          </span>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-slate transition-colors group-hover:text-ink" aria-hidden="true" />
        </span>
      </a>
    </li>
  );
}

/*
 * Portfolio: live websites we built sliding by in an endless loop (the shared .marquee animation;
 * pauses on hover or keyboard focus, stops for reduced motion and scrolls by hand), then links
 * to the full portfolio and the case studies.
 */
export default function HomePortfolio() {
  return (
    <section id="portfolio" aria-labelledby="portfolio-heading" className="scroll-mt-20 bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <SectionIntro
          id="portfolio-heading"
          eyebrow="Our Portfolio"
          title="Websites We Have Built"
          lead="Live websites and online stores we designed and built for businesses in real estate, lifestyle, jewellery and more. Tap any one to visit it."
        />

        <div
          role="region"
          aria-label="Websites we built"
          className="-mx-4 mt-8 overflow-hidden lg:mt-10 py-2 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] sm:-mx-6 lg:-mx-12 motion-reduce:overflow-x-auto"
        >
          <div
            className="marquee flex w-max [&:focus-within]:[animation-play-state:paused]"
            style={{ animationDuration: `${WORK_SITES.length * 6}s` }}
          >
            <ul className="flex gap-6 pr-6">
              {WORK_SITES.map((site) => (
                <SiteCard key={site.url} site={site} />
              ))}
            </ul>
            <ul aria-hidden="true" className="flex gap-6 pr-6 motion-reduce:hidden">
              {WORK_SITES.map((site) => (
                <SiteCard key={`${site.url}-copy`} site={site} repeat />
              ))}
            </ul>
          </div>
        </div>

        <div className="btn-row mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/portfolio" className="btn-honey">
            View Our Portfolio <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/case-studies" className="btn-light">
            See Case Studies
          </Link>
        </div>
      </div>
    </section>
  );
}

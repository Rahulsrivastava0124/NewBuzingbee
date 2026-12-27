"use client";

import { WRAP } from "./shared";

/*
 * 2. Trusted By: client logos, then the platforms we build and advertise on.
 */

// w/hh: the file's pixel size; heights tuned so wide and stacked logos read at a similar size
const CLIENT_LOGOS = [
  { name: "Ambition Health Care Pharma", src: "/clients/ambition-health-care-pharma.webp", w: 438, hh: 180, h: "h-12" },
  { name: "Prakriti", src: "/clients/prakriti.webp", w: 754, hh: 180, h: "h-10" },
  { name: "Clanford Public School", src: "/clients/clanford-public-school.webp", w: 446, hh: 180, h: "h-14" },
  { name: "Ayuamrit Wellness", src: "/clients/ayuamrit-wellness.webp", w: 179, hh: 180, h: "h-16" },
  { name: "Dr. Suman Anand Jha", src: "/clients/dr-suman-anand-jha.webp", w: 229, hh: 180, h: "h-16" },
  { name: "Ollivo", src: "/clients/ollivo.webp", w: 324, hh: 180, h: "h-14" },
  { name: "The Biryan", src: "/clients/the-biryan.webp", w: 180, hh: 180, h: "h-16" },
  { name: "Orchid", src: "/clients/orchid.webp", w: 866, hh: 180, h: "h-9" },
  { name: "IIGL", src: "/clients/iigl.webp", w: 162, hh: 56, h: "h-12" },
  { name: "Triconnix", src: "/clients/triconnix.webp", w: 174, hh: 157, h: "h-12" },
];

// logos from svglogos.dev (CC0) unless noted; heights tuned so the marks read at a similar size.
// w/hh: the SVG viewBox size, so the browser reserves the right box before it loads.
// invertDark: black wordmarks; in dark mode invert + hue-rotate(180) flips light/dark but keeps hues
const PLATFORMS = [
  { name: "Google", href: "https://ads.google.com/intl/en_in/home/", src: "/brands/google.svg", w: 512, hh: 168, h: "h-7" },
  { name: "Meta", href: "https://www.facebook.com/business", src: "/brands/meta.svg", w: 512, hh: 104, h: "h-6", invertDark: true },
  { name: "Instagram", href: "https://business.instagram.com/", src: "/brands/instagram.svg", w: 512, hh: 146, h: "h-7", invertDark: true },
  { name: "YouTube", href: "https://www.youtube.com/ads/", src: "/brands/youtube.svg", w: 512, hh: 116, h: "h-6", invertDark: true },
  { name: "LinkedIn", href: "https://business.linkedin.com/", src: "/brands/linkedin.svg", w: 512, hh: 128, h: "h-6" },
  { name: "Shopify", href: "https://www.shopify.com/in", src: "/brands/shopify.svg", w: 256, hh: 292, h: "h-7", label: true },
  // Hostinger + PhonePe: Simple Icons (CC0); Cashfree: Wikimedia Commons (public domain)
  { name: "Hostinger", href: "https://www.hostinger.com/in", src: "/brands/hostinger.svg", w: 24, hh: 24, h: "h-6", label: true },
  { name: "Cashfree", href: "https://www.cashfree.com/", src: "/brands/cashfree.svg", w: 148, hh: 25, h: "h-5", invertDark: true },
  { name: "PhonePe", href: "https://www.phonepe.com/business-solutions/", src: "/brands/phonepe.svg", w: 24, hh: 24, h: "h-6", label: true },
];

export default function TrustedBy() {
  return (
    <section aria-labelledby="trusted-heading" className="bg-paper">
      {/* clients: same full-bleed lined marquee row as the platforms row */}
      <div className="border-y border-ink/10">
        <div className={`${WRAP} flex flex-col lg:flex-row lg:items-stretch`}>
          <h2 id="trusted-heading" className="flex shrink-0 items-center pt-6 text-[15px] font-normal text-slate lg:w-[260px] lg:py-8 lg:pr-10">
            Trusted by businesses across industries
          </h2>
          {/* marquee: list rendered twice and slid -50% so the loop is seamless */}
          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="marquee flex h-full w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex" aria-hidden={copy === 1}>
                  {CLIENT_LOGOS.map((logo) => (
                    <li key={logo.name} className="flex shrink-0 items-center border-l border-ink/10 px-8 py-3 xl:px-10">
                      <img
                        src={logo.src}
                        alt={`${logo.name} logo`}
                        width={logo.w}
                        height={logo.hh}
                        decoding="async"
                        // full-colour logos drawn for light backgrounds: keep a white plate behind them in dark mode
                        className={`${logo.h} box-content w-auto max-w-none dark:rounded dark:bg-white dark:p-1.5`}
                      />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// shown separately, further down the page
export function Platforms() {
  return (
    <section aria-label="Platforms we build and grow on" className="bg-paper">
      {/* full-bleed top/bottom lines; content stays on the page grid */}
      <div className="border-y border-ink/10">
        <div className={`${WRAP} flex flex-col lg:flex-row lg:items-stretch`}>
          <p className="flex shrink-0 items-center pt-6 text-[15px] text-slate lg:w-[260px] lg:py-8 lg:pr-10">
            Platforms we build and grow on
          </p>
          {/* marquee: list rendered twice and slid -50% so the loop is seamless */}
          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <div className="marquee flex h-full w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex" aria-hidden={copy === 1}>
                  {PLATFORMS.map((brand, i) => (
                    <li key={brand.name} className="flex shrink-0 border-l border-ink/10">
                      <a
                        href={brand.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={copy === 1 ? -1 : undefined} // the second copy is only for the loop
                        className="flex items-center gap-2 px-8 py-6 transition-opacity hover:opacity-70 lg:py-8 xl:px-10"
                      >
                        <img
                          src={brand.src}
                          alt={`${brand.name} logo`}
                          width={brand.w}
                          height={brand.hh}
                          // the first logo is the page's first content image: don't delay it
                          loading={copy === 0 && i === 0 ? "eager" : "lazy"}
                          decoding="async"
                          className={`${brand.h} w-auto ${
                            "invertDark" in brand ? "dark:invert dark:hue-rotate-180" : ""
                          }`}
                        />
                        {brand.label && (
                          <span aria-hidden="true" className="text-lg font-semibold text-ink">
                            {brand.name}
                          </span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

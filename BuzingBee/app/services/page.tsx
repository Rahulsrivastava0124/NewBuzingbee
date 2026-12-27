"use client";

import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import AuditButton from "@/components/AuditButton";
import CTABanner from "@/components/CTABanner";
import Industries from "@/components/home/Industries";
import { serviceCategories } from "@/lib/data";
import { SERVICE_PAGES } from "@/lib/servicePages";

export default function ServicesPage() {
  const [activeTab, setActiveTab] = React.useState(serviceCategories[0].id);

  const activeCategory = serviceCategories.find((cat) => cat.id === activeTab);

  // navbar Services dropdown links to /services#<category-id>
  React.useEffect(() => {
    const syncTab = () => {
      const id = window.location.hash.slice(1);
      if (serviceCategories.some((cat) => cat.id === id)) setActiveTab(id);
    };
    syncTab();
    window.addEventListener("hashchange", syncTab);
    return () => window.removeEventListener("hashchange", syncTab);
  }, []);

  return (
    <>
      <section className="pt-32 md:pt-40 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute top-20 right-0 w-72 h-72 bg-accent/10 rounded-full blur-[120px]" />
        <div className="container-max relative z-10">
          <h1 className="heading-page">
            Digital Marketing <span className="rounded-lg bg-honey/30 px-2 [box-decoration-break:clone]">Services</span> in India
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Websites, marketing and automation for growing businesses, planned
            around your goals and done by one team.
          </p>
          {/* crawlable links to every service landing page */}
          <nav aria-label="Service pages" className="mt-8">
            <ul className="grid grid-cols-2 gap-2.5 text-left sm:gap-3 lg:grid-cols-5">
              {SERVICE_PAGES.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/services/${p.slug}`}
                    className="group flex h-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 sm:px-4 sm:py-3.5 transition-colors hover:border-accent"
                  >
                    <span>
                      <span className="block text-[15px] font-semibold leading-snug text-textHeading">{p.name}</span>
                      <span className="mt-1 block text-[13px] text-textMuted">From {p.from}</span>
                    </span>
                    <ArrowUpRight className="hidden h-4 w-4 shrink-0 sm:block text-textMuted transition-colors group-hover:text-accent" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section className="section-padding pt-4 md:pt-6">
        <div className="container-max">
          <div className="flex flex-wrap justify-center gap-2.5 md:gap-3 mb-7 md:mb-8">
            {serviceCategories.map((cat) => (
              <button
                key={cat.id}
                // anchor target for /services#<category-id> links (navbar, footer)
                id={cat.id}
                className={`scroll-mt-28 px-4 md:px-5 py-2 rounded-full font-semibold border transition-colors text-sm md:text-base whitespace-nowrap ${
                  activeTab === cat.id
                    ? "bg-accent text-textHeading border-accent"
                    : "bg-bgSection text-textHeading border-border hover:bg-accent/10"
                }`}
                onClick={() => setActiveTab(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {activeCategory && (
            <div className="mx-auto mb-8 grid max-w-5xl items-center gap-6 text-center md:grid-cols-2 md:gap-12 md:text-left">
              <div>
                <h2 className="heading-sub mb-2">
                  {activeCategory.label}
                </h2>
                <p className="text-textBody text-base md:text-lg leading-relaxed">
                  {activeCategory.description}
                </p>
              </div>
              <Image
                // new element per tab, so the previous tab's picture never lingers
                key={activeCategory.id}
                src={`/assets/services/category-${activeCategory.id}.webp`}
                alt={activeCategory.imageAlt}
                width={1448}
                height={1086}
                sizes="(min-width: 768px) 488px, 100vw"
                className="img-fade aspect-[4/3] w-full rounded-[28px] object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {activeCategory?.services.map((service) => (
              <div
                key={service.title}
                className="bg-card border border-border rounded-[18px] p-6 md:p-7 flex flex-col hover:border-accent/35 hover:shadow-[0_12px_32px_rgba(236,173,16,0.10)] transition-all duration-300"
              >
                <h3 className="text-xl font-bold text-textHeading font-heading mb-4">
                  {service.title}
                </h3>
                <ul className="mb-5 space-y-2.5 text-textBody text-sm leading-relaxed">
                  {service.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto border-t border-border/70 pt-4">
                  <AuditButton
                    service={service.title}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accentHover transition-colors shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </AuditButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Industries />

      <CTABanner />
    </>
  );
}

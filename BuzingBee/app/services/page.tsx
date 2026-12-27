"use client";

import TabPill from "@/components/TabPill";
import GradientTitle from "@/components/GradientTitle";
import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import AuditButton from "@/components/AuditButton";
import CTABanner from "@/components/CTABanner";
import IconTile from "@/components/IconTile";
import Industries from "@/components/home/Industries";
import { serviceCategories } from "@/lib/data";
import { CARD_ICONS, PAGE_ICONS } from "@/lib/serviceIcons";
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
            Digital Marketing <span className="text-gradient">Services</span> in India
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
                    className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 sm:px-4 sm:py-3.5 transition-colors hover:border-accent"
                  >
                    <span className="flex items-start justify-between">
                      {PAGE_ICONS[p.slug] && <IconTile {...PAGE_ICONS[p.slug]} />}
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-textMuted transition-colors group-hover:text-accent" aria-hidden="true" />
                    </span>
                    <span className="text-[15px] font-semibold leading-snug text-textHeading">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section className="section-padding pt-4 md:pt-6">
        <div className="container-max">
          <div className="tab-scroll mb-7 md:mb-8">
            <div role="group" aria-label="Services" className="tab-track mx-auto">
              {serviceCategories.map((cat) => (
                <TabPill
                  track="services"
                  key={cat.id}
                  // anchor target for /services#<category-id> links (navbar, footer)
                  id={cat.id}
                  aria-pressed={activeTab === cat.id}
                  className="scroll-mt-28"
                  onClick={(e) => {
                    setActiveTab(cat.id);
                    e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
                  }}
                >
                  {cat.label}
                </TabPill>
              ))}
            </div>
          </div>

          {activeCategory && (
            <div key={`intro-${activeCategory.id}`} className="tab-panel mx-auto mb-8 grid max-w-5xl items-center gap-6 text-center md:grid-cols-2 md:gap-12 md:text-left">
              <div>
                <h2 className="heading-sub mb-2">
                  <GradientTitle>{activeCategory.label}</GradientTitle>
                </h2>
                <p className="text-textBody text-base md:text-lg leading-relaxed">
                  {activeCategory.description}
                </p>
              </div>
              <Image
                src={`/assets/services/category-${activeCategory.id}.webp`}
                alt={activeCategory.imageAlt}
                width={1448}
                height={1086}
                sizes="(min-width: 768px) 488px, 100vw"
                className="img-fade aspect-[4/3] w-full rounded-[28px] object-cover"
              />
            </div>
          )}

          <div key={activeTab} className="tab-panel grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {activeCategory?.services.map((service) => {
              const art = CARD_ICONS[service.title];
              return (
                <div
                  key={service.title}
                  className="group bg-card border border-border rounded-[18px] p-6 md:p-7 flex flex-col hover:border-accent/35 hover:shadow-[0_12px_32px_rgba(236,173,16,0.10)] transition-all duration-300"
                >
                  {art && (
                    <div className="mb-5 flex items-center justify-between gap-3">
                      <IconTile icon={art.icon} color={art.color} />
                      {/* the platforms this service works on; always on white, so every logo keeps its colours */}
                      <ul aria-label="Platforms" className="flex -space-x-1.5">
                        {art.logos.map(({ name, icon: Logo, color }) => (
                          <li
                            key={name}
                            title={name}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink/10 bg-white text-[#12141c] shadow-sm ring-2 ring-card"
                          >
                            <Logo className="h-[18px] w-[18px]" style={color ? { color } : undefined} />
                            <span className="sr-only">{name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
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
              );
            })}
          </div>
        </div>
      </section>

      <Industries />

      <CTABanner />
    </>
  );
}

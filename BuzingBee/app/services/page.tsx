"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import CTABanner from "@/components/CTABanner";
import { serviceCategories } from "@/lib/data";
import { SERVICE_PAGES } from "@/lib/servicePages";
import { SITE_CONFIG } from "@/lib/constants";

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
      <section className="pt-32 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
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
            <ul className="flex flex-wrap justify-center gap-2.5">
              {SERVICE_PAGES.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/services/${p.slug}`}
                    className="inline-flex rounded-full border border-border bg-bgSection px-4 py-2 text-sm font-medium text-textHeading hover:border-accent/60"
                  >
                    {p.name}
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
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                    {activeCategory.label}
                  </span>
                  <span className="text-xs text-textMuted font-medium">
                    {service.items.length} key deliverable
                    {service.items.length > 1 ? "s" : ""}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-textHeading font-heading mb-2">
                  {service.title}
                </h3>
                <p className="text-sm text-textMuted leading-relaxed mb-4">
                  Planned around your business, with clear goals and regular
                  reports on what the work brings in.
                </p>
                <div className="mb-4 rounded-xl bg-bgSection/60 border border-border/60 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-2">
                    What&apos;s included
                  </p>
                  <ul className="space-y-2.5 text-textBody text-sm leading-relaxed">
                    {service.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-border/70">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-textMuted">
                      Ideal for
                    </p>
                    <p className="text-sm font-medium text-textHeading mt-1">
                      Brands ready to scale this channel
                    </p>
                  </div>
                  <Link
                    href={`/contact?service=${encodeURIComponent(service.title)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accentHover transition-colors shrink-0"
                  >
                    Start <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-12 px-4 sm:px-6 lg:px-8 bg-bgSection">
        <div className="container-max">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div>
              <h2 className="heading-section mb-6">
                Ready to Talk About Your{" "}
                <span className="rounded-lg bg-honey/30 px-2 [box-decoration-break:clone]">Project</span>?
              </h2>
              <p className="text-textBody text-base md:text-lg leading-relaxed mb-6">
                Tell us what you want to achieve. Whether it is a quick question
                or a full project, we will reply with honest advice and a clear
                quote.
              </p>
              <ul className="space-y-4 mb-8">
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  </div>
                  <span className="text-textBody">
                    Quick response times — we value your time
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  </div>
                  <span className="text-textBody">
                    Plans made for your business, not copied templates
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  </div>
                  <span className="text-textBody">
                    Expert team with years of industry experience
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  </div>
                  <span className="text-textBody">
                    Transparent communication throughout the project
                  </span>
                </li>
              </ul>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href={`tel:${SITE_CONFIG.phoneTel}`}
                  className="btn-primary"
                >
                  Call Now
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-lg border border-accent text-accent font-semibold hover:bg-accent/5 transition-all"
                >
                  Get in Touch
                </Link>
              </div>
            </div>
            <div className="bg-card border border-border rounded-2xl p-8 md:p-10">
              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="text-center">
                  <div className="text-4xl font-bold text-accent font-numeric mb-2">
                    500+
                  </div>
                  <p className="text-sm text-textMuted">Projects Completed</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-accent font-numeric mb-2">
                    200+
                  </div>
                  <p className="text-sm text-textMuted">Happy Clients</p>
                </div>
              </div>
              <div className="mb-8 p-6 bg-bgSection rounded-xl border border-border/50">
                <h4 className="text-lg font-bold text-textHeading mb-3">
                  Why Choose BuzingBee?
                </h4>
                <ul className="space-y-2 text-sm text-textMuted">
                  <li>✓ AI-First Development Approach</li>
                  <li>✓ Multi-Service Expertise</li>
                  <li>✓ Proven Track Record</li>
                  <li>✓ 24/7 Support Available</li>
                </ul>
              </div>
              <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
                <p className="text-sm font-semibold text-accent mb-2">
                  💼 Limited Time Offer
                </p>
                <p className="text-xs text-textMuted">
                  Get 20% off on your first service package when you book this
                  week
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CTABanner />
    </>
  );
}

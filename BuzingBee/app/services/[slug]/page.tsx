import GradientTitle from "@/components/GradientTitle";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check, Clock, MapPin, Phone, Star } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import AuditButton from "@/components/AuditButton";
import GoogleReviews from "@/components/home/GoogleReviews";
import HomeFAQ from "@/components/home/HomeFAQ";
import HomePortfolio from "@/components/home/HomePortfolio";
import PricingPreview from "@/components/home/PricingPreview";
import OfficeMap from "@/components/OfficeMap";
import { fetchGoogleReviews } from "@/lib/googleReviews";
import { SERVICE_PAGES, getServicePage } from "@/lib/servicePages";
import { SITE_CONFIG, WHATSAPP_URL } from "@/lib/constants";
import { canonicalForPath, jsonLd } from "@/lib/seo";

// only the slugs listed in lib/servicePages.ts exist; anything else is a 404
export const dynamicParams = false;
// city pages show Google reviews, which refresh hourly
export const revalidate = 3600;

export function generateStaticParams() {
  return SERVICE_PAGES.map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = getServicePage(slug);
  if (!page) return {};
  const path = `/services/${page.slug}`;
  return {
    // absolute: the services layout's own title stops the root "%s | BuzingBee" template
    title: { absolute: `${page.metaTitle} | ${SITE_CONFIG.name}` },
    description: page.metaDescription,
    keywords: page.keywords,
    alternates: { canonical: path },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: path,
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
    },
  };
}

export default async function ServiceLandingPage({ params }: Params) {
  const { slug } = await params;
  const page = getServicePage(slug);
  if (!page) notFound();
  const city = page.areaServed?.type === "City" ? page.areaServed.name : null;
  const reviews = city ? await fetchGoogleReviews() : null;

  const url = canonicalForPath(`/services/${page.slug}`);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: page.name,
        serviceType: page.name,
        description: page.metaDescription,
        url,
        provider: { "@id": `${SITE_CONFIG.url}/#organization` },
        areaServed: { "@type": page.areaServed?.type ?? "Country", name: page.areaServed?.name ?? "India" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: page.name,
          itemListElement: page.offerings.map((o) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: o.title, description: o.desc },
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: page.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: canonicalForPath("/") },
          { "@type": "ListItem", position: 2, name: "Services", item: canonicalForPath("/services") },
          { "@type": "ListItem", position: 3, name: page.name, item: url },
        ],
      },
    ],
  };

  const others = SERVICE_PAGES.filter((p) => p.slug !== page.slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />

      {/* Hero */}
      <section className="bg-paper px-4 pb-10 pt-36 sm:px-6 lg:px-12 lg:pt-44">
        <div className="mx-auto grid max-w-[1100px] items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div>
            <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate">
              <Link href="/" className="hover:text-ink">Home</Link>
              <span className="mx-2">/</span>
              <Link href="/services" className="hover:text-ink">Services</Link>
              <span className="mx-2">/</span>
              <span className="text-ink">{page.name}</span>
            </nav>
            <p className="mb-4 inline-flex rounded-full bg-[#fdb905]/20 px-4 py-1.5 text-sm font-semibold text-ink">
              {page.eyebrow}
            </p>
            <h1 className="max-w-[20ch] text-[34px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[48px]">
              <GradientTitle>{page.heading}</GradientTitle>
            </h1>
            <p className="mt-6 max-w-[60ch] text-lg leading-relaxed text-slate">{page.intro}</p>
            <div className="btn-row mt-8 flex flex-wrap gap-4">
              {city ? (
                <>
                  <a href={`tel:${SITE_CONFIG.phoneTel}`} className="btn-honey">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    Call {SITE_CONFIG.phone}
                  </a>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-light">
                    <FaWhatsapp className="h-5 w-5 text-[#25d366]" aria-hidden="true" />
                    <span><span className="max-sm:hidden">Chat on </span>WhatsApp</span>
                  </a>
                </>
              ) : (
                <>
                  <AuditButton service={page.name} className="btn-honey">
                    <ArrowUpRight className="h-5 w-5" />
                  </AuditButton>
                  <Link href="/pricing" className="btn-light">
                    View pricing
                  </Link>
                </>
              )}
            </div>
            {city && (
              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-slate">
                {reviews && (
                  <a href={reviews.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
                    <Star className="h-4 w-4 fill-[#fdb905] text-[#fdb905]" aria-hidden="true" />
                    <strong className="font-semibold text-ink">{reviews.rating.toFixed(1)}</strong> from {reviews.total.toLocaleString("en-IN")} Google reviews
                  </a>
                )}
                <Link href="/pricing" className="hover:text-ink">
                  Website plans from <strong className="font-semibold text-ink">₹9,999</strong> a month
                </Link>
              </p>
            )}
          </div>
          <Image
            src={page.image ?? `/assets/services/${page.slug}-hero.webp`}
            alt={page.imageAlt}
            width={1448}
            height={1086}
            priority
            sizes="(min-width: 1148px) 526px, (min-width: 1024px) 50vw, 100vw"
            className="img-fade aspect-[4/3] w-full rounded-[28px] object-cover shadow-[0_20px_50px_rgba(31,27,18,0.08)]"
          />
        </div>
      </section>

      {/* What we do */}
      <section className="bg-comb/50 px-4 py-10 lg:py-12 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-[1100px]">
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-16">
            <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
              <GradientTitle>{page.offeringsTitle ?? "What we do"}</GradientTitle>
            </h2>
            {page.offeringsLead && (
              <p className="mt-4 leading-relaxed text-slate lg:mt-0 lg:w-[42%] lg:shrink-0">{page.offeringsLead}</p>
            )}
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {page.offerings.map((o) => (
              <li key={o.title} className="rounded-card border border-ink/10 bg-surface p-6">
                <h3 className="flex items-start gap-3 text-lg font-semibold text-ink">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-[#fdb905]" aria-hidden="true" />
                  {o.href ? (
                    <Link href={o.href} className="underline decoration-[#fdb905] decoration-2 underline-offset-4">
                      {o.title}
                    </Link>
                  ) : (
                    o.title
                  )}
                </h3>
                <p className="mt-2 pl-8 leading-relaxed text-slate">{o.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {page.showWebsites && (
        <>
          <HomePortfolio />
          <PricingPreview websitesOnly />
        </>
      )}

      {/* Who it is for */}
      {page.audience && (
        <section className="bg-paper px-4 py-10 sm:px-6 lg:px-12 lg:py-12">
          <div className="mx-auto max-w-[1100px]">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-16">
              <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]"><GradientTitle>{page.audience.title}</GradientTitle></h2>
              <p className="mt-4 leading-relaxed text-slate lg:mt-0 lg:w-[42%] lg:shrink-0">{page.audience.lead}</p>
            </div>
            <dl className="mt-8 grid gap-x-10 sm:grid-cols-2">
              {page.audience.items.map((a) => (
                <div key={a.title} className="border-t border-ink/10 py-5">
                  <dt className="text-lg font-semibold text-ink">{a.title}</dt>
                  <dd className="mt-1 leading-relaxed text-slate">{a.desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {reviews && <GoogleReviews data={reviews} />}

      {/* Process */}
      <section className="bg-paper px-4 py-10 lg:py-12 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-[1100px]">
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-16">
            <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink sm:text-[36px]">
              <GradientTitle>{page.processIntro?.title ?? "How we work"}</GradientTitle>
            </h2>
            {page.processIntro && (
              <p className="mt-4 leading-relaxed text-slate lg:mt-0 lg:w-[42%] lg:shrink-0">{page.processIntro.lead}</p>
            )}
          </div>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {page.process.map((step, i) => (
              <li key={step.title} className="border-t-2 border-[#fdb905] pt-4">
                <span className="text-sm font-semibold text-slate">{page.processIntro?.label ?? "Step"} {i + 1}</span>
                <h3 className="mt-1 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-slate">{step.desc}</p>
              </li>
            ))}
          </ol>
          {page.processIntro && <p className="mt-8 text-[15px] leading-relaxed text-slate">{page.processIntro.note}</p>}
        </div>
      </section>

      <HomeFAQ faqs={page.faqs} />

      {/* Office: address, hours and map */}
      {city && (
        <section className="bg-comb/50 px-4 py-10 sm:px-6 lg:px-12 lg:py-12">
          <div className="mx-auto grid max-w-[1100px] items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink sm:text-[36px]"><GradientTitle>{`Visit our ${city} office`}</GradientTitle></h2>
              <ul className="mt-6 space-y-4 text-ink">
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#fdb905]" aria-hidden="true" />
                  {SITE_CONFIG.address}
                </li>
                <li className="flex gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#fdb905]" aria-hidden="true" />
                  {SITE_CONFIG.workingHours}
                </li>
                <li className="flex gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#fdb905]" aria-hidden="true" />
                  <a href={`tel:${SITE_CONFIG.phoneTel}`} className="hover:underline">{SITE_CONFIG.phone}</a>
                </li>
              </ul>
              <a href={SITE_CONFIG.googleBusiness.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-light mt-7">
                Get directions
                <ArrowUpRight className="h-5 w-5" />
              </a>
            </div>
            <div className="h-72 overflow-hidden rounded-[28px] border border-ink/10 lg:h-80">
              <OfficeMap />
            </div>
          </div>
        </section>
      )}

      {/* CTA + related */}
      <section className="bg-paper px-4 py-10 lg:py-12 sm:px-6 lg:px-12">
        <div className="mx-auto max-w-[1100px] rounded-card bg-[#0b0d14] p-8 text-white sm:p-12">
          <h2 className="text-[26px] font-semibold text-white sm:text-[32px]"><GradientTitle on="dark">{`Ready to talk about ${page.name}?`}</GradientTitle></h2>
          <p className="mt-3 max-w-[55ch] text-white/70">
            Book a free one-to-one consultation. We will look at where you are today and suggest the next steps.
          </p>
          <AuditButton service={page.name} className="btn-honey mt-6">
            <ArrowUpRight className="h-5 w-5" />
          </AuditButton>
        </div>
        <div className="mx-auto mt-12 max-w-[1100px]">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-slate">More services</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  href={`/services/${o.slug}`}
                  className="inline-flex rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:border-[#fdb905]"
                >
                  {o.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/services"
                className="inline-flex rounded-full border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:border-[#fdb905]"
              >
                All services
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}

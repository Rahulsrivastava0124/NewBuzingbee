import type { Metadata } from "next";
import CaseStudyCard from "@/components/CaseStudyCard";
import { fetchCaseStudyCards } from "@/lib/caseStudy";
import { SITE_CONFIG } from "@/lib/constants";
import { jsonLd } from "@/lib/seo";

// Built ahead and refreshed every 5 minutes, like /blog
export const revalidate = 300;

const baseMetadata: Metadata = {
  title: "Case Studies — Real Results for Real Businesses",
  description:
    "See how BuzingBee has helped businesses grow with digital marketing, websites, SEO and AI automation: what each client needed, what we did and the results.",
  keywords: [
    "case studies",
    "digital marketing results",
    "BuzingBee success stories",
    "client results",
    "SEO case study",
    "web development case study",
  ],
  alternates: { canonical: "/case-studies" },
  openGraph: {
    title: "Case Studies — Real Results for Real Businesses",
    description:
      "See how BuzingBee delivers measurable growth for clients across industries.",
    url: "/case-studies",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Case Studies — Real Results for Real Businesses",
    description:
      "See how BuzingBee delivers measurable growth for clients across industries.",
    images: ["/og-image.png"],
  },
};

// keep the page out of the index while there are no case studies (thin "coming soon" page)
export async function generateMetadata(): Promise<Metadata> {
  const items = await fetchCaseStudyCards().catch(() => []);
  return { ...baseMetadata, robots: { index: items.length > 0, follow: true } };
}

export default async function CaseStudiesPage() {
  let items: Awaited<ReturnType<typeof fetchCaseStudyCards>> = [];

  try {
    items = await fetchCaseStudyCards();
  } catch (err) {
    console.error("[CaseStudiesPage] Failed to fetch case studies:", err);
    // on a refresh, throwing keeps the last good page instead of caching an empty one
    if (process.env.NEXT_PHASE !== "phase-production-build") throw err;
    items = [];
  }

  const schemaData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "BuzingBee Case Studies",
    description:
      "Real-world results delivered for clients through digital marketing and technology solutions.",
    url: `${SITE_CONFIG.url}/case-studies`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((cs, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE_CONFIG.url}/case-studies/${cs.slug}`,
        name: cs.title,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(schemaData) }}
      />

      {/* Hero */}
      <section className="pt-32 md:pt-40 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute top-10 right-10 w-72 h-72 bg-accent/10 rounded-full blur-[120px]" />
        <div className="container-max relative z-10">
          <span className="inline-block bg-accent/10 text-accent text-sm font-semibold px-4 py-1.5 rounded-full mb-4 border border-accent/20">
            Proven Results
          </span>
          <h1 className="heading-page">
            Digital Marketing <span className="text-gradient">Case Studies</span>
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            What each client needed, what we did and the results, for businesses
            across different industries.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="section-padding pt-4">
        <div className="container-max">
          <h2 className="sr-only">All case studies</h2>
          {items.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-textMuted text-lg">
                Case studies coming soon. Check back shortly!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {items.map((cs, i) => (
                <CaseStudyCard
                  key={cs.id}
                  title={cs.title}
                  slug={cs.slug}
                  client={cs.client}
                  industry={cs.industry}
                  summary={cs.summary}
                  image={cs.image}
                  category={cs.category}
                  metrics={cs.metrics}
                  index={i}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

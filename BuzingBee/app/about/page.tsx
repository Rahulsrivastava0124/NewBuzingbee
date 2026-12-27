import type { Metadata } from "next";
import { AboutCTA, AboutHero, AboutServices, CoreTeam, CoreValues, HowWeUseAI, HowWeWork, MissionVision } from "@/components/about";
import HomeFAQ from "@/components/home/HomeFAQ";
import { ABOUT_FAQS } from "@/lib/about";
import { SITE_CONFIG } from "@/lib/constants";
import { breadcrumbList, canonicalForPath, jsonLd } from "@/lib/seo";

const TITLE = "About BuzingBee | Digital Marketing & AI Agency in India";
const DESCRIPTION =
  "Meet BuzingBee, a digital marketing and AI agency in India. Discover our team, mission, expertise and approach to helping businesses grow online.";

export const metadata: Metadata = {
  // absolute: the brand is already in the title
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/about",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const url = canonicalForPath("/about");
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": `${url}#webpage`,
      url,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "en-IN",
      // the Organization itself is described in app/layout.tsx
      mainEntity: { "@id": `${SITE_CONFIG.url}/#organization` },
    },
    breadcrumbList([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
    ]),
    {
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: ABOUT_FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function AboutPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      <AboutHero />
      <MissionVision />
      <CoreValues />
      <CoreTeam />
      <AboutServices />
      <HowWeWork />
      <HowWeUseAI />
      <HomeFAQ faqs={ABOUT_FAQS} />
      <AboutCTA />
    </>
  );
}

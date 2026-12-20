import type { Metadata } from "next";
import HomeContent from "@/components/home/HomeContent";
import HomeCaseStudies from "@/components/home/HomeCaseStudies";
import HomeBlog from "@/components/home/HomeBlog";
import GoogleReviews from "@/components/home/GoogleReviews";
import { fetchCaseStudies } from "@/lib/caseStudy";
import { fetchBlogCards } from "@/lib/blog";
import { fetchGoogleReviews } from "@/lib/googleReviews";
import { HOME_FAQS } from "@/lib/home";
import { SITE_CONFIG } from "@/lib/constants";

// The page is built ahead and refreshed every 10 minutes, so new case studies and
// posts show up without making every visit wait on the API.
export const revalidate = 600;

const TITLE = "Digital Marketing & AI Agency in India | BuzingBee";
const DESCRIPTION =
  "BuzingBee is a digital marketing agency in India offering SEO, Google Ads, Meta Ads, website development and AI automation to grow your business.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://buzingbee.com/" },
  // openGraph/twitter replace the layout's whole object, so the shared fields are repeated
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-image.png"] },
};

// FAQ structured data, from the same questions the FAQ section shows
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: HOME_FAQS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

export default async function HomePage() {
  const next = { next: { revalidate: 600 } };
  const [caseStudies, posts, reviews] = await Promise.all([
    fetchCaseStudies(next).catch((err) => {
      console.error("[HomePage] Failed to fetch case studies:", err);
      return [];
    }),
    fetchBlogCards(next).catch((err) => {
      console.error("[HomePage] Failed to fetch blog posts:", err);
      return [];
    }),
    fetchGoogleReviews(),
  ]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <HomeContent
        caseStudies={
          <HomeCaseStudies
            key="case-studies"
            items={caseStudies.slice(0, 3).map(({ id, title, slug, client, industry, summary, image, category, metrics }) => ({
              id,
              title,
              slug,
              client,
              industry,
              summary,
              image,
              category,
              metrics,
            }))}
          />
        }
        reviews={reviews && <GoogleReviews key="reviews" data={reviews} />}
        blog={posts.length > 0 && <HomeBlog key="blog" posts={posts.slice(0, 3)} />}
      />
    </>
  );
}

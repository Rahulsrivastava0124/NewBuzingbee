import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portfolio — Our Work & Case Studies",
  description:
    "See projects by BuzingBee: websites, Google and Meta ads, SEO and social media marketing for schools, clinics, cafes and other businesses.",
  keywords: [
    "portfolio",
    "case studies",
    "website projects",
    "marketing case studies",
    "BuzingBee portfolio",
  ],
  alternates: {
    canonical: "/portfolio",
  },
  openGraph: {
    title: "Portfolio — Our Work & Case Studies",
    description:
      "See projects by BuzingBee: websites, Google and Meta ads, SEO and social media marketing for schools, clinics, cafes and other businesses.",
    url: "/portfolio",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Portfolio — Our Work & Case Studies",
    description:
      "See projects by BuzingBee: websites, Google and Meta ads, SEO and social media marketing for schools, clinics, cafes and other businesses.",
  },
};

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

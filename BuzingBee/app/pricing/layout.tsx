import type { Metadata } from "next";
import HomeFAQ from "@/components/home/HomeFAQ";
import { PRICING_FAQS } from "@/lib/data";

export const metadata: Metadata = {
  title: "Pricing Plans: Website & Marketing Packages",
  description:
    "Choose from our flexible pricing plans: Basic, Standard, and Premium. Get a professional website with domain, hosting, SEO, and more starting at ₹9,999 a month.",
  keywords: [
    "pricing plans",
    "digital marketing pricing",
    "website package cost",
    "startup pricing",
    "BuzingBee pricing",
  ],
  alternates: {
    canonical: "/pricing",
  },
  openGraph: {
    title: "Pricing Plans: Website & Marketing Packages",
    description:
      "Compare BuzingBee website plans and service plans for marketing, ads, app development and AI.",
    url: "/pricing",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pricing Plans: Website & Marketing Packages",
    description:
      "Compare BuzingBee website plans and service plans for marketing, ads, app development and AI.",
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <HomeFAQ faqs={PRICING_FAQS} />
    </>
  );
}

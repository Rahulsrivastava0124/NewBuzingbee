import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Startup Plans: Website, Marketing & Ads Packages",
  description:
    "Startup plans for new brands on a small budget: website, Google, social media and ads, added one stage at a time. Clear prices, month to month.",
  keywords: [
    "startup plans",
    "affordable pricing",
    "minimal cost startup services",
    "digital marketing startup plan",
    "web development startup package",
  ],
  openGraph: {
    title: "Startup Plans | BuzingBee",
    description:
      "Website, marketing, ads and automation in small plans for each startup stage. See prices upfront or build your own.",
    type: "website",
    url: "/startup",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  alternates: {
    canonical: "/startup",
  },
  twitter: {
    card: "summary_large_image",
    title: "Startup Plans | BuzingBee",
    description:
      "Website, marketing, ads and automation in small plans for each startup stage. See prices upfront or build your own.",
  },
};

export default function StartupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

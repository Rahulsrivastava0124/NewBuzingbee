import type { Metadata } from "next";
import {
  AboutCTA,
  AboutHero,
  MissionVision,
  OurStory,
  Timeline,
  WhyUs,
} from "@/components/about";
import HomeAbout from "@/components/home/HomeAbout";

export const metadata: Metadata = {
  title: "About BuzingBee — Story, Mission & Process",
  description:
    "Explore BuzingBee's story, mission and modern process for building digital products, performance marketing systems, and AI-first growth solutions.",
  keywords: [
    "about BuzingBee",
    "AI-first agency",
    "marketing and development company",
    "BuzingBee story",
  ],
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About BuzingBee — Story, Mission & Process",
    description:
      "The story behind BuzingBee's digital marketing, development, and AI-first growth services.",
    url: "/about",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "About BuzingBee — Story, Mission & Process",
    description:
      "The story behind BuzingBee's digital marketing, development, and AI-first growth services.",
  },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <HomeAbout />
      <OurStory />
      <MissionVision />
      <WhyUs />
      <Timeline />
      <AboutCTA />
    </>
  );
}

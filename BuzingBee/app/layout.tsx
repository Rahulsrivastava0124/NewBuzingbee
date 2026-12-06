import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import PageViewTracker from "@/components/PageViewTracker";
import { SITE_CONFIG } from "@/lib/constants";

// General Sans, self-hosted from app/fonts (the regular weights the site uses)
const generalSans = localFont({
  src: [
    { path: "./fonts/GeneralSans-Light.otf", weight: "300", style: "normal" },
    { path: "./fonts/GeneralSans-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/GeneralSans-Medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/GeneralSans-Semibold.otf", weight: "600", style: "normal" },
    { path: "./fonts/GeneralSans-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-general-sans",
  display: "swap",
  // Preloading all five weights (~150 KB) competed with the CSS the first paint
  // needs; text now paints in the size-matched fallback and swaps when they arrive
  preload: false,
});
 

export const metadata: Metadata = {
  title: {
    default: "BuzingBee | Digital Marketing, SEO & AI Automation Agency",
    template: `%s | ${SITE_CONFIG.name}`,
  },
  alternates: {
    canonical: "https://buzingbee.com/",
  },
  description:
    "Get more customers with BuzingBee: high-converting websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation. Let's grow your business.",
  metadataBase: new URL(SITE_CONFIG.url),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: "BuzingBee | Digital Marketing, SEO & AI Automation Agency",
    description:
      "Get more customers with BuzingBee: high-converting websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation. Let's grow your business.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BuzingBee | Digital Marketing, SEO & AI Automation Agency",
    description:
      "Get more customers with BuzingBee: high-converting websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation. Let's grow your business.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      // ProfessionalService is a LocalBusiness type: lets Google tie the brand to its Dhanbad address for local searches
      "@type": ["Organization", "ProfessionalService"],
      "@id": `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      // spellings people search with, so "buzing bee" / "buzzing bee" resolve to this brand
      alternateName: ["Buzing Bee", "BuzingBee Digital", "Buzzing Bee Dhanbad"],
      telephone: SITE_CONFIG.phone,
      areaServed: [
        { "@type": "City", name: "Dhanbad" },
        { "@type": "State", name: "Jharkhand" },
        { "@type": "Country", name: "India" },
      ],
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:00",
        closes: "19:00",
      },
      url: SITE_CONFIG.url,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_CONFIG.url}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
      },
      image: `${SITE_CONFIG.url}/og-image.png`,
      description:
        "BuzingBee is a digital marketing and AI agency in Dhanbad, Jharkhand, offering SEO, Google and Meta ads, websites and automation.",
      email: SITE_CONFIG.email,
      knowsAbout: [
        "SEO",
        "AI SEO",
        "LLM SEO",
        "Generative Engine Optimization",
        "Answer Engine Optimization",
        "Local SEO",
        "AI automation",
        "AI chatbot development",
        "Google Ads",
        "Meta Ads",
        "Social media marketing",
        "Performance marketing",
        "Web development",
        "Web application development",
        "Mobile app development",
      ],
      sameAs: Object.values(SITE_CONFIG.socials),
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: SITE_CONFIG.phone,
        email: SITE_CONFIG.email,
        areaServed: "Worldwide",
        availableLanguage: ["English", "Hindi"],
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: "01, Bank Rd, Bank More",
        addressLocality: "Dhanbad",
        addressRegion: "Jharkhand",
        postalCode: "826007",
        addressCountry: "IN",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_CONFIG.url}/#website`,
      name: SITE_CONFIG.name,
      alternateName: "Buzing Bee",
      url: SITE_CONFIG.url,
      description: "Digital marketing, SEO and AI automation to grow your business online.",
      publisher: { "@id": `${SITE_CONFIG.url}/#organization` },
      hasPart: [
        {
          "@type": ["WebPage", "SiteNavigationElement"],
          "@id": `${SITE_CONFIG.url}/#home`,
          name: "Home",
          url: `${SITE_CONFIG.url}/`,
          isPartOf: { "@id": `${SITE_CONFIG.url}/#website` },
        },
        // main sections, so search engines see them as the site's key pages
        ...[
          ["Shopify Stores", "/services/shopify-development"],
          ["Performance Marketing", "/services/performance-marketing"],
          ["AI Automation", "/services/ai-automation"],
          ["Our Services", "/services"],
          ["Our Portfolio", "/portfolio"],
          ["About BuzingBee", "/about"],
          ["Contact Us", "/contact"],
          ["Pricing Plans", "/pricing"],
          ["Our Blog", "/blog"],
        ].map(([name, path]) => ({
          "@type": ["WebPage", "SiteNavigationElement"],
          "@id": `${SITE_CONFIG.url}${path}#page`,
          name,
          url: `${SITE_CONFIG.url}${path}`,
          isPartOf: { "@id": `${SITE_CONFIG.url}/#website` },
        })),
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={generalSans.variable}>
      {/* These scripts sit at the start of <body>, not in <head>: browser extensions inject their own
          scripts into <head> before React hydrates, which shifts head children and breaks hydration. */}
      <body className="font-body antialiased overflow-x-hidden">
        {/* light by default; apply a saved "dark" choice before any content paints so it never flashes light */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Footer />
        <WhatsAppButton />
        <PageViewTracker />
      </body>
    </html>
  );
}

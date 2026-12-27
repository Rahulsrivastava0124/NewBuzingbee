import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "@/styles/globals.css";
import Navbar from "@/components/Navbar";
import RouteProgress from "@/components/RouteProgress";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import PageViewTracker from "@/components/PageViewTracker";
import { SITE_CONFIG } from "@/lib/constants";
import { jsonLd } from "@/lib/seo";

// Google Analytics 4. Set only in .env.production, so local visits are not counted.
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

// General Sans, self-hosted from app/fonts (the regular weights the site uses)
const generalSans = localFont({
  src: [
    { path: "./fonts/GeneralSans-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/GeneralSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/GeneralSans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/GeneralSans-Semibold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/GeneralSans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-general-sans",
  display: "swap",
  // Preloading all five weights (~115 KB as .woff2, ~230 KB as the old .otf) competed with the CSS the first paint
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
    "Digital marketing agency serving businesses across India: websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation.",
  metadataBase: new URL(SITE_CONFIG.url),
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: "BuzingBee | Digital Marketing, SEO & AI Automation Agency",
    description:
      "Digital marketing agency serving businesses across India: websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BuzingBee | Digital Marketing, SEO & AI Automation Agency",
    description:
      "Digital marketing agency serving businesses across India: websites, SEO, Google & Meta Ads, AI agents and WhatsApp automation.",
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

// The agency serves all of India; shared by the Organization and its contact point
const AREA_SERVED = { "@type": "Country", name: "India" };

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      // ProfessionalService is a LocalBusiness type: the office is in Dhanbad, the service area is all of India
      "@type": ["Organization", "ProfessionalService"],
      "@id": `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      // spellings people search with, so "buzing bee" / "buzzing bee" resolve to this brand
      alternateName: [SITE_CONFIG.googleBusiness.name, "Buzing Bee", "BuzingBee Digital", "Buzzing Bee"],
      telephone: SITE_CONFIG.phone,
      areaServed: AREA_SERVED,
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
        "BuzingBee is a digital marketing and AI agency serving businesses across India, offering SEO, Google and Meta ads, websites and automation.",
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
      hasMap: SITE_CONFIG.googleBusiness.mapUrl,
      geo: {
        "@type": "GeoCoordinates",
        latitude: SITE_CONFIG.googleBusiness.latitude,
        longitude: SITE_CONFIG.googleBusiness.longitude,
      },
      sameAs: [...Object.values(SITE_CONFIG.socials), SITE_CONFIG.googleBusiness.url],
      // main number first (calls + WhatsApp), then the alternative call number
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: SITE_CONFIG.phone,
          email: SITE_CONFIG.email,
          areaServed: AREA_SERVED,
          availableLanguage: ["English", "Hindi"],
        },
        {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: SITE_CONFIG.altPhone,
          areaServed: AREA_SERVED,
          availableLanguage: ["English", "Hindi"],
        },
      ],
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
          ["WhatsApp Automation", "/services/whatsapp-automation"],
          ["Digital Marketing Services", "/services"],
          ["About BuzingBee", "/about"],
          ["Contact Us", "/contact"],
          ["Pricing Plans", "/pricing"],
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
          dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
        />
        <RouteProgress />
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Footer />
        <WhatsAppButton />
        <PageViewTracker />
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
            <Script id="google-analytics">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}

import type { ComponentType } from "react";
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  Code2,
  GraduationCap,
  HeartPulse,
  Layers,
  LineChart,
  MapPin,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Palette,
  PenTool,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  UtensilsCrossed,
  Workflow,
  Cpu,
  Users,
} from "lucide-react";
import { FaShopify, FaWhatsapp, FaGoogle, FaMeta } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import {
  SiFacebook,
  SiGoogleads,
  SiGoogleanalytics,
  SiGooglegemini,
  SiGooglemaps,
  SiGooglesearchconsole,
  SiHubspot,
  SiInstagram,
  SiLinkedin,
  SiMeta,
  SiNextdotjs,
  SiOpenai,
  SiPerplexity,
  SiShopify,
  SiWhatsapp,
  SiWordpress,
  SiYoutube,
  SiZapier,
} from "react-icons/si";

/* Homepage copy (the approved "Website Content & SEO" document). */

type Icon = ComponentType<{ className?: string; style?: React.CSSProperties }>;

export type PillarItem = { title: string; desc: string; icon: Icon; color: string };

export type Pillar = {
  id: string;
  number: string;
  /** the pillar's own section */
  label: string;
  title: string;
  lead: string;
  tagline?: string;
  cta: string;
  ctaHref: string;
  accent: string;
  icon: Icon;
  /** illustration beside the intro (public/assets/home, 1448 × 1086) */
  image: string;
  imageAlt: string;
  items: PillarItem[];
};

export const PILLARS: Pillar[] = [
  {
    id: "ai-automation",
    number: "01",
    label: "AI & Automation Services",
    title: "AI Automation for Everyday Business Work",
    lead:
      "We set up AI automation for businesses across India: chatbots that reply to enquiries, WhatsApp follow-ups, and workflows that move data between your tools, so your team spends less time on repetitive tasks.",
    cta: "Explore AI Automation",
    ctaHref: "/services/ai-automation",
    accent: "#4f46e5",
    icon: Bot,
    image: "/assets/home/pillar-ai-automation.webp",
    imageAlt: "AI chatbot, WhatsApp automation and CRM workflow handling customer enquiries automatically",
    items: [
      {
        title: "AI Agents & Virtual Assistants",
        desc: "Assistants that answer customer questions, qualify leads and book appointments, trained on your business details.",
        icon: Cpu,
        color: "#4f46e5",
      },
      {
        title: "WhatsApp Business Automation",
        desc: "Auto-replies, lead follow-ups, order updates and broadcasts on the WhatsApp Business API.",
        icon: FaWhatsapp,
        color: "#25d366",
      },
      {
        title: "AI Chatbot Development",
        desc: "A chatbot on your website that answers common questions, collects enquiries and passes them to your team.",
        icon: MessageSquare,
        color: "#6d3df2",
      },
      {
        title: "CRM & Workflow Automation",
        desc: "Forms, CRM, sheets, email and payments connected, so leads and orders move without copy-paste.",
        icon: Workflow,
        color: "#0ea5e9",
      },
    ],
  },
  {
    id: "commerce",
    number: "02",
    label: "Website & E-commerce Development",
    title: "Websites That Load Fast and Bring in Enquiries",
    lead:
      "For most customers, your website is the first place they check you out. As a website development company in India, we build sites that are quick, work well on phones, are set up for SEO and make it easy to contact you.",
    cta: "Start Your Website",
    ctaHref: "/contact",
    accent: "#95bf47",
    icon: ShoppingBag,
    image: "/assets/home/pillar-website-ecommerce.webp",
    imageAlt: "Fast business website and online store on laptop and phone, with a new order notification",
    items: [
      {
        title: "Custom Website Development",
        desc: "Business websites with clear pages, simple navigation and contact forms placed where people look for them.",
        icon: Code2,
        color: "#f97316",
      },
      {
        title: "E-commerce & Shopify Development",
        desc: "Shopify and custom stores with good product pages, a short checkout and payment and shipping set up.",
        icon: FaShopify,
        color: "#95bf47",
      },
      {
        title: "Mobile Application Development",
        desc: "Android and iOS apps for bookings, orders or customer accounts, connected to the tools you already use.",
        icon: Smartphone,
        color: "#0ea5e9",
      },
      {
        title: "UI/UX Design",
        desc: "Page layouts and screens planned around what your customers need to find and do.",
        icon: PenTool,
        color: "#e0349a",
      },
    ],
  },
  {
    id: "growth",
    number: "03",
    label: "Digital Marketing & Growth Services",
    title: "Digital Marketing Services in India",
    lead:
      "We help businesses get found on Google, run ads that bring enquiries and keep their social media active. Every campaign is tracked, so you can see what each rupee brings back.",
    cta: "Get a Marketing Plan",
    ctaHref: "/contact",
    accent: "#6d3df2",
    icon: Megaphone,
    image: "/assets/home/pillar-digital-marketing.webp",
    imageAlt: "SEO, Google and Meta ads and social media bringing more leads, shown on search, phone and analytics",
    items: [
      {
        title: "Search Engine Optimization (SEO)",
        desc: "Keyword research, competitor checks, on-page and technical SEO, content and link building to rank higher on Google.",
        icon: Search,
        color: "#4285f4",
      },
      {
        title: "Local SEO & Google Business Profile",
        desc: "A complete Google Business Profile and local SEO so you show up in “near me” searches and on Google Maps.",
        icon: MapPin,
        color: "#ea4335",
      },
      {
        title: "AI Search Optimization (GEO & AEO)",
        desc: "Clear answers and business details set up so ChatGPT, Gemini and Google's AI Overviews can find, quote and mention you.",
        icon: Sparkles,
        color: "#9b3ff0",
      },
      {
        title: "Google Ads Management",
        desc: "Search, Display and remarketing campaigns that show your business to people already searching for it.",
        icon: FaGoogle,
        color: "#4285f4",
      },
      {
        title: "Meta Ads Management",
        desc: "Facebook and Instagram ads with clear targeting, lead forms and regular creative testing.",
        icon: FaMeta,
        color: "#0866ff",
      },
      {
        title: "Performance Marketing & Lead Generation",
        desc: "Ads, landing pages and tracking planned around cost per lead, adjusted every week from the numbers.",
        icon: LineChart,
        color: "#e0349a",
      },
      {
        title: "Social Media Marketing",
        desc: "Regular posts, reels and page management that keep your brand in front of customers.",
        icon: Users,
        color: "#f97316",
      },
      {
        title: "Branding & Creative Design",
        desc: "Logos, brand colours, ad creatives and social media designs that look consistent everywhere.",
        icon: Palette,
        color: "#e0349a",
      },
    ],
  },
];

/* While this runs, each Core Services button flips between its label and its own `offer`. Every offer is
   one the site already makes, so change it there too: 20% off (/services), free audit and 1:1 call (top
   bar), starting prices and the free domain (plans in lib/data.ts). After `endsAt` the buttons go back
   to their plain label by themselves. */
export const NEW_YEAR_OFFER = {
  terms: "New Year offer: 20% off your first service package when you book this week. Free domain comes with our website plans.",
  endsAt: "2027-01-10T23:59:59+05:30",
};

/* Core Services cards: one per service page, each with the logos of the platforms it covers.
   A logo without a color (ChatGPT, Next.js) takes the text color, so it works in dark mode. */
export type BrandLogo = { name: string; icon: Icon; color?: string };

export type CoreService = {
  title: string;
  summary: string;
  href: string;
  cta: string;
  /** what the button flips to while NEW_YEAR_OFFER runs */
  offer: string;
  accent: string;
  logos: BrandLogo[];
};

export const CORE_SERVICES: CoreService[] = [
  {
    title: "Search Engine Optimization",
    summary: "Rank higher on Google Search and Maps with technical SEO, content, local SEO and a well-run Google Business Profile.",
    href: "/services/seo",
    cta: "Rank on Google",
    offer: "Free SEO Audit",
    accent: "#4285f4",
    logos: [
      { name: "Google", icon: FcGoogle },
      { name: "Google Search Console", icon: SiGooglesearchconsole, color: "#458cf5" },
      { name: "Google Maps", icon: SiGooglemaps, color: "#34a853" },
    ],
  },
  {
    title: "AI Search (GEO & AEO)",
    summary: "Help ChatGPT, Gemini, Perplexity and Google AI Overviews find your business and mention it in their answers.",
    href: "/services/ai-seo-geo",
    cta: "Show Up in AI",
    offer: "New Year 20% OFF",
    accent: "#8e75b2",
    logos: [
      { name: "ChatGPT", icon: SiOpenai },
      { name: "Gemini", icon: SiGooglegemini, color: "#8e75b2" },
      { name: "Perplexity", icon: SiPerplexity, color: "#1fb8cd" },
    ],
  },
  {
    title: "Google & Meta Ads",
    summary: "Google Ads and Meta Ads campaigns with landing pages and conversion tracking, measured by the leads and sales they bring.",
    href: "/services/performance-marketing",
    cta: "Get More Leads",
    offer: "Free 1:1 Ads Call",
    accent: "#0081fb",
    logos: [
      { name: "Google Ads", icon: SiGoogleads, color: "#4285f4" },
      { name: "Meta", icon: SiMeta, color: "#0081fb" },
      { name: "Google Analytics", icon: SiGoogleanalytics, color: "#e37400" },
    ],
  },
  {
    title: "Social Media Marketing",
    summary: "Posts, reels and campaigns for Instagram, Facebook, LinkedIn and YouTube that build your brand and bring enquiries.",
    href: "/services/social-media-marketing",
    cta: "Grow My Brand",
    offer: "From ₹14,999/mo",
    accent: "#e4405f",
    logos: [
      { name: "Instagram", icon: SiInstagram, color: "#e4405f" },
      { name: "Facebook", icon: SiFacebook, color: "#0866ff" },
      { name: "LinkedIn", icon: SiLinkedin, color: "#0a66c2" },
      { name: "YouTube", icon: SiYoutube, color: "#ff0000" },
    ],
  },
  {
    title: "Websites & E-commerce",
    summary: "Fast, mobile-friendly business websites and Shopify stores, designed to turn visitors into enquiries and orders.",
    href: "/services/website-development",
    cta: "Build My Website",
    offer: "1 Year Free Domain",
    accent: "#95bf47",
    logos: [
      { name: "Shopify", icon: SiShopify, color: "#7ab55c" },
      { name: "WordPress", icon: SiWordpress, color: "#21759b" },
      { name: "Next.js", icon: SiNextdotjs },
    ],
  },
  {
    title: "AI & Business Automation",
    summary: "AI chatbots, WhatsApp automation and CRM workflows that answer customers, follow up on leads and cut repetitive work.",
    href: "/services/ai-automation",
    cta: "Automate My Work",
    offer: "From ₹24,999",
    accent: "#4f46e5",
    logos: [
      { name: "WhatsApp", icon: SiWhatsapp, color: "#25d366" },
      { name: "HubSpot", icon: SiHubspot, color: "#ff7a59" },
      { name: "Zapier", icon: SiZapier, color: "#ff4f00" },
    ],
  },
];

export const HOME_ABOUT = {
  title: "A Digital Marketing Agency That Works as Part of Your Team",
  paragraphs: [
    "BuzingBee is a digital marketing agency in India. We work with startups, small businesses and established brands on their marketing, websites and automation.",
    "One team handles your ads, SEO, social media, website and AI automation, so everything is planned together around what your business needs.",
    "Clicks and impressions are not the goal. We measure our work by the enquiries, customers and sales it brings you.",
    "Whether you are starting out, moving into new cities or growing an established brand, we plan the next steps with you and do the work.",
  ],
  closing: "Your goals set the plan. Your results show whether it worked.",
};

/* Why Choose BuzingBee */
export const HOME_REASONS: { title: string; description: string; icon: Icon }[] = [
  { title: "We Learn Your Business First", icon: Briefcase, description: "Before planning anything, we study your business, your competitors and how your customers decide to buy." },
  { title: "Decisions Based on Numbers", icon: BarChart3, description: "We track every campaign and change what is not working, instead of guessing." },
  { title: "Plans for Your Industry", icon: Target, description: "A clinic, a school and a restaurant need different marketing. We plan for how your customers buy." },
  { title: "AI Where It Helps", icon: Sparkles, description: "We use AI and automation for the repetitive work, and people for the ideas and decisions." },
  { title: "Clear Reporting", icon: MessagesSquare, description: "Regular reports in plain language, and a team you can reach on WhatsApp or a call." },
  { title: "Everything in One Team", icon: Layers, description: "Branding, website, ads, SEO and automation from one team, so you do not have to manage several agencies." },
  { title: "Focused on Results", icon: TrendingUp, description: "We measure success by enquiries, customers and sales, not likes and impressions." },
  { title: "Clients Across India", icon: MapPin, description: "We work with businesses all over India through video calls, WhatsApp and a named contact person for your project." },
];

export const HOME_MISSION =
  "To help businesses across India get more customers online, with honest marketing, good websites and useful automation.";
export const HOME_VISION =
  "To be the agency growing businesses in India trust for their marketing and technology, known for clear work and real results.";

/* Working process */
export const HOME_PROCESS = [
  { step: "01", title: "Discover & Analyze", description: "We learn your goals, study your competitors and customers, and check how your website, ads and social pages are doing today." },
  { step: "02", title: "Strategize & Plan", description: "We write a plan: which channels to use, which keywords to target, what content to make and the numbers we aim for." },
  { step: "03", title: "Execute & Implement", description: "We run the campaigns, create the content and build the website or automation, keeping you updated as we go." },
  { step: "04", title: "Measure & Optimize", description: "We check the results every week, keep what works, fix what does not and report back to you." },
];

/* Industries: each links to the service that fits it best. */
export const INDUSTRIES: { name: string; desc: string; icon: Icon; href: string; image: string; imageAlt: string }[] = [
  {
    name: "Real Estate & Property Development",
    desc: "Property enquiries and site visits for residential and commercial projects, through Google Ads, Meta Ads and SEO.",
    icon: Building2,
    href: "/services/performance-marketing",
    image: "/assets/home/industry-real-estate.webp",
    imageAlt: "Property consultant showing a new apartment building to a young couple",
  },
  {
    name: "Healthcare & Medical Industry",
    desc: "More appointment enquiries and better online reviews for hospitals, clinics and doctors, within healthcare advertising rules.",
    icon: HeartPulse,
    href: "/services/performance-marketing",
    image: "/assets/home/industry-healthcare.webp",
    imageAlt: "Doctor talking to a patient beside a phone with an online appointment calendar",
  },
  {
    name: "Restaurants, Hospitality & Banquet Halls",
    desc: "More walk-ins, orders and event bookings through local SEO, Google Maps, social media and local ads.",
    icon: UtensilsCrossed,
    href: "/services/performance-marketing",
    image: "/assets/home/industry-restaurant.webp",
    imageAlt: "Restaurant owner beside a phone with a map and a table booking button",
  },
  {
    name: "Education & Institutions",
    desc: "Admission enquiries from students and parents for schools, colleges and coaching centres, through ads and SEO.",
    icon: GraduationCap,
    href: "/services/performance-marketing",
    image: "/assets/home/industry-education.webp",
    imageAlt: "Student and mother looking at a school admission page on a laptop",
  },
  {
    name: "E-commerce & D2C Brands",
    desc: "More online orders through Shopify stores, product ads and marketing that brings buyers back.",
    icon: Store,
    href: "/services/shopify-development",
    image: "/assets/home/industry-ecommerce.webp",
    imageAlt: "Skincare brand owner packing an order beside her online store on a phone",
  },
];

/* Portfolio projects named in the approved content. `image` is a file in public/assets/work;
   the card shows a plain panel until that file exists. */
export const HOME_PROJECTS: { name: string; desc: string; image: string; imageAlt: string }[] = [
  { name: "Exalt World School, Patna", desc: "Google Ads, Meta Ads and SEO solutions focused on admission enquiries and digital visibility.",
    image: "/assets/work/exalt-world-school-cover.webp", imageAlt: "Admission campaign illustration for Exalt World School, Patna" },
  { name: "Astropoints", desc: "Website design and digital marketing for an astrology services platform.",
    image: "/assets/work/astropoints-cover.webp", imageAlt: "Astrology services website illustration for Astropoints" },
  { name: "Sanvi Footwear", desc: "Social media marketing, targeted advertising and creative brand promotion.",
    image: "/assets/work/sanvi-footwear-cover.webp", imageAlt: "Social media campaign illustration for Sanvi Footwear" },
  { name: "Peachwave Cakes & Cafe", desc: "Facebook ads and local campaigns to bring more people to the cafe.",
    image: "/assets/work/peachwave.webp", imageAlt: "Peachwave Cakes & Cafe website home page" },
  { name: "DreamzWeddings", desc: "Website design and development for a matrimonial platform.",
    image: "/assets/work/dreamzweddings-cover.webp", imageAlt: "Matrimonial website illustration for DreamzWeddings" },
  { name: "Care and Cure Clinic", desc: "A clear, easy-to-use website for a healthcare clinic.",
    image: "/assets/work/care-and-cure-clinic-cover.webp", imageAlt: "Healthcare clinic website illustration for Care and Cure Clinic" },
];

export const HOME_FAQS: { q: string; a: string }[] = [
  { q: "What is BuzingBee?", a: "BuzingBee is a digital marketing and AI solutions agency in India offering SEO, performance marketing, Google Ads, Meta Ads, social media marketing, website development, branding and business automation services." },
  { q: "How much does digital marketing cost in India?", a: "Digital marketing costs vary depending on the selected services, industry competition, campaign objectives and advertising budget. BuzingBee provides customized proposals based on your business requirements." },
  { q: "How long does SEO take to show results?", a: "SEO typically requires several months of consistent optimization. Results depend on website quality, keyword competition, content authority and existing search visibility." },
  { q: "Can BuzingBee help my business appear in ChatGPT and Google AI Overviews?", a: "We work on AEO and GEO: clear content, structured business information and mentions on trusted sites, which make it easier for AI tools to find and mention you. No agency can guarantee a place in a specific AI answer." },
  { q: "Which industries does BuzingBee work with?", a: "Our focus industries include real estate, healthcare, restaurants and hospitality, education, and e-commerce businesses." },
  { q: "How do I get started with BuzingBee?", a: "You can request a free growth consultation through our website. Our team will understand your requirements and recommend a customized digital strategy." },
];

/* Portfolio strip on the home page: live websites we built, with a home page screenshot each
   (public/assets/work, 720 × 900). `detail` is the line under the name: what we built and where. */
export type WorkSite = { name: string; detail: string; url: string; image: string };

export const WORK_SITES: WorkSite[] = [
  { name: "Godrej Green Vistas", detail: "Project website · Real estate", url: "https://godrej-green.com/", image: "/assets/work/godrej-green-vistas.webp" },
  { name: "Emami Aastha", detail: "Project website · Kolkata", url: "https://kolkataprojects.com/Emami_Aastha/index.html", image: "/assets/work/emami-aastha.webp" },
  { name: "DTC Skyler", detail: "Project website · Kolkata", url: "https://kolkataprojects.com/DTC%20Skyler/index.html", image: "/assets/work/dtc-skyler.webp" },
  { name: "Sugam Morya", detail: "Project website · Kolkata", url: "https://kolkataprojects.com/Sugam_morya/index.html", image: "/assets/work/sugam-morya.webp" },
  { name: "Aadvika View Township", detail: "Project website · Howrah", url: "https://aadvika.home-point.in/", image: "/assets/work/aadvika-view-township.webp" },
  { name: "Godrej Blue", detail: "Landing page · New Alipore, Kolkata", url: "https://godrej-blue.com/L2/index.html", image: "/assets/work/godrej-blue.webp" },
  { name: "Orchid", detail: "Online store · Lifestyle", url: "https://orchid.lifestyle/", image: "/assets/work/orchid-lifestyle.webp" },
  { name: "Prakriti", detail: "Online store · Jewellery", url: "https://prakriti.one/", image: "/assets/work/prakriti.webp" },
  { name: "Peachwave Cakes & Cafe", detail: "Website · Bakery & cafe", url: "https://peachwave.org/", image: "/assets/work/peachwave.webp" },
];

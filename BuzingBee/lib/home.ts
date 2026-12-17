import type { ComponentType } from "react";
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  Code2,
  Gauge,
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
  HelpCircle,
} from "lucide-react";
import { FaShopify, FaWhatsapp, FaGoogle, FaMeta } from "react-icons/fa6";

/* Homepage copy (the approved "Website Content & SEO" document). */

type Icon = ComponentType<{ className?: string; style?: React.CSSProperties }>;

export type PillarItem = { title: string; desc: string; icon: Icon; color: string };

export type Pillar = {
  id: string;
  number: string;
  /** card name in "Core Services" */
  eyebrow: string;
  /** card text in "Core Services" */
  summary: string;
  /** service page the "Core Services" card links to */
  href: string;
  serviceCta: string;
  /** the pillar's own section */
  label: string;
  title: string;
  lead: string;
  tagline?: string;
  cta: string;
  ctaHref: string;
  accent: string;
  icon: Icon;
  items: PillarItem[];
};

export const PILLARS: Pillar[] = [
  {
    id: "ai-automation",
    number: "01",
    eyebrow: "AI & Business Automation",
    summary:
      "AI agents, chatbots, WhatsApp automation and CRM workflows that answer customers, follow up on leads and cut repetitive work.",
    href: "/services/ai-automation",
    serviceCta: "Explore AI Solutions",
    label: "AI & Automation Services",
    title: "AI Automation for Everyday Business Work",
    lead:
      "We set up AI automation for businesses across India: chatbots that reply to enquiries, WhatsApp follow-ups, and workflows that move data between your tools, so your team spends less time on repetitive tasks.",
    cta: "Explore AI Automation Services",
    ctaHref: "/services/ai-automation",
    accent: "#4f46e5",
    icon: Bot,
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
    eyebrow: "Website & E-commerce Development",
    summary:
      "Fast, mobile-friendly websites, online stores and apps, designed to turn visitors into enquiries and orders.",
    href: "/services/shopify-development",
    serviceCta: "Explore Development Services",
    label: "Website & E-commerce Development",
    title: "Websites That Load Fast and Bring in Enquiries",
    lead:
      "For most customers, your website is the first place they check you out. As a website development company in India, we build sites that are quick, work well on phones, are set up for SEO and make it easy to contact you.",
    cta: "Start Your Website Project",
    ctaHref: "/contact",
    accent: "#95bf47",
    icon: ShoppingBag,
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
      {
        title: "Website Performance Optimization",
        desc: "Faster pages, lighter images and technical fixes that help both Google rankings and visitors.",
        icon: Gauge,
        color: "#6d3df2",
      },
    ],
  },
  {
    id: "growth",
    number: "03",
    eyebrow: "Digital Marketing & Business Growth",
    summary:
      "SEO, Google Ads, Meta Ads, social media and lead generation, plus optimisation for AI search tools like ChatGPT.",
    href: "/services/performance-marketing",
    serviceCta: "Explore Marketing Services",
    label: "Digital Marketing & Growth Services",
    title: "Digital Marketing Services in India",
    lead:
      "We help businesses get found on Google, run ads that bring enquiries and keep their social media active. Every campaign is tracked, so you can see what each rupee brings back.",
    cta: "Get Your Customized Marketing Strategy",
    ctaHref: "/contact",
    accent: "#6d3df2",
    icon: Megaphone,
    items: [
      {
        title: "Search Engine Optimization (SEO)",
        desc: "Keyword research, competitor checks, on-page and technical SEO, content and link building to rank higher on Google.",
        icon: Search,
        color: "#4285f4",
      },
      {
        title: "Performance Marketing",
        desc: "Paid campaigns planned around cost per lead and cost per sale, adjusted every week from the numbers.",
        icon: LineChart,
        color: "#e0349a",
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
        title: "Social Media Marketing",
        desc: "Regular posts, reels and page management that keep your brand in front of customers.",
        icon: Users,
        color: "#f97316",
      },
      {
        title: "Lead Generation Services",
        desc: "Ads, landing pages and tracking set up to bring enquiries from people likely to buy, with follow-up built in.",
        icon: BarChart3,
        color: "#fdb905",
      },
      {
        title: "Generative Engine Optimization (GEO)",
        desc: "Content and business details set up so AI tools like ChatGPT and Gemini can find and mention your business.",
        icon: Sparkles,
        color: "#9b3ff0",
      },
      {
        title: "Answer Engine Optimization (AEO)",
        desc: "Clear answers to the questions customers ask, written so search engines and assistants can quote them.",
        icon: HelpCircle,
        color: "#0ea5e9",
      },
      {
        title: "Local SEO & Google Business Profile",
        desc: "A complete Google Business Profile and local SEO so you show up in “near me” searches and on Google Maps.",
        icon: MapPin,
        color: "#ea4335",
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
export const INDUSTRIES: { name: string; desc: string; icon: Icon; href: string }[] = [
  {
    name: "Real Estate & Property Development",
    desc: "Property enquiries and site visits for residential and commercial projects, through Google Ads, Meta Ads and SEO.",
    icon: Building2,
    href: "/services/performance-marketing",
  },
  {
    name: "Healthcare & Medical Industry",
    desc: "More appointment enquiries and better online reviews for hospitals, clinics and doctors, within healthcare advertising rules.",
    icon: HeartPulse,
    href: "/services/performance-marketing",
  },
  {
    name: "Restaurants, Hospitality & Banquet Halls",
    desc: "More walk-ins, orders and event bookings through local SEO, Google Maps, social media and local ads.",
    icon: UtensilsCrossed,
    href: "/services/performance-marketing",
  },
  {
    name: "Education & Institutions",
    desc: "Admission enquiries from students and parents for schools, colleges and coaching centres, through ads and SEO.",
    icon: GraduationCap,
    href: "/services/performance-marketing",
  },
  {
    name: "E-commerce & D2C Brands",
    desc: "More online orders through Shopify stores, product ads and marketing that brings buyers back.",
    icon: Store,
    href: "/services/shopify-development",
  },
];

/* Portfolio projects named in the approved content */
export const HOME_PROJECTS = [
  { name: "Exalt World School, Patna", desc: "Google Ads, Meta Ads and SEO solutions focused on admission enquiries and digital visibility." },
  { name: "Astropoints", desc: "Website design and digital marketing for an astrology services platform." },
  { name: "Sanvi Footwear", desc: "Social media marketing, targeted advertising and creative brand promotion." },
  { name: "Peachwave Cakes & Cafe", desc: "Facebook ads and local campaigns to bring more people to the cafe." },
  { name: "DreamzWeddings", desc: "Website design and development for a matrimonial platform." },
  { name: "Care and Cure Clinic", desc: "A clear, easy-to-use website for a healthcare clinic." },
];

/* Pricing: package types (quotes are customized) */
export const HOME_PACKAGES: { title: string; desc: string; icon: Icon }[] = [
  { title: "Website Development Packages", icon: Code2, desc: "Websites for startups, growing businesses and larger companies, priced by pages and features." },
  { title: "Digital Marketing Packages", icon: Megaphone, desc: "Customized SEO, social media marketing, performance advertising and lead generation solutions." },
  { title: "AI & Automation Packages", icon: Bot, desc: "Chatbots, WhatsApp automation and workflows, priced by what we automate." },
];

/* Free growth audit: what the consultation covers */
export const AUDIT_POINTS = [
  "Website & Digital Presence Analysis",
  "SEO & Search Visibility Opportunities",
  "Competitor & Market Analysis",
  "Advertising & Lead Generation Opportunities",
  "Social Media & Brand Positioning",
  "AI & Business Automation Opportunities",
];

export const HOME_FAQS: { q: string; a: string }[] = [
  { q: "What is BuzingBee?", a: "BuzingBee is a digital marketing and AI solutions agency in India offering SEO, performance marketing, Google Ads, Meta Ads, social media marketing, website development, branding and business automation services." },
  { q: "Which is the best digital marketing agency in India?", a: "It depends on your industry, goals and budget. Look for an agency with experience in your industry, clear reporting, a plan made for your business and real client results you can check. BuzingBee handles marketing, websites and automation in one team and plans each project around the client." },
  { q: "Does BuzingBee provide digital marketing services across India?", a: "Yes. BuzingBee works with startups, small businesses and established brands across India through online consultations, remote collaboration and structured project management." },
  { q: "How much does digital marketing cost in India?", a: "Digital marketing costs vary depending on the selected services, industry competition, campaign objectives and advertising budget. BuzingBee provides customized proposals based on your business requirements." },
  { q: "How can digital marketing help my business grow?", a: "It helps more of the right people find your business online, contact you and buy, and it lets you see exactly where each enquiry came from." },
  { q: "Does BuzingBee provide lead generation services?", a: "Yes. BuzingBee develops lead generation strategies using Google Ads, Meta Ads, SEO, landing pages, conversion tracking and targeted marketing campaigns." },
  { q: "How long does SEO take to show results?", a: "SEO typically requires several months of consistent optimization. Results depend on website quality, keyword competition, content authority and existing search visibility." },
  { q: "What is the difference between SEO, AEO and GEO?", a: "SEO focuses on organic search visibility, AEO focuses on delivering clear answers to user questions, and GEO focuses on improving discoverability across generative AI-powered search platforms." },
  { q: "Can BuzingBee help my business appear in ChatGPT and Google AI Overviews?", a: "We work on AEO and GEO: clear content, structured business information and mentions on trusted sites, which make it easier for AI tools to find and mention you. No agency can guarantee a place in a specific AI answer." },
  { q: "Which industries does BuzingBee work with?", a: "Our focus industries include real estate, healthcare, restaurants and hospitality, education, and e-commerce businesses." },
  { q: "Does BuzingBee provide website development services?", a: "Yes. BuzingBee provides custom website development, e-commerce development, Shopify solutions, responsive design and website performance optimization." },
  { q: "How do I get started with BuzingBee?", a: "You can request a free growth consultation through our website. Our team will understand your requirements and recommend a customized digital strategy." },
];

import type { ComponentType } from "react";
import {
  BarChart3,
  Bot,
  Building2,
  Code2,
  GitBranch,
  GraduationCap,
  HeartPulse,
  LineChart,
  Megaphone,
  MessageSquare,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  UtensilsCrossed,
  Workflow,
  Cpu,
} from "lucide-react";
import { FaShopify, FaWhatsapp } from "react-icons/fa6";

/*
 * Homepage copy that is not owned elsewhere. Service descriptions reuse the wording on
 * the service pages (lib/servicePages.ts) and the old homepage overview; nothing here adds
 * new facts or figures. Results, projects and testimonials live in their own data files.
 */

type Icon = ComponentType<{ className?: string; style?: React.CSSProperties }>;

export type PillarItem = { title: string; desc: string; icon: Icon; color: string };

export type Pillar = {
  id: string;
  number: string;
  eyebrow: string;
  title: string;
  lead: string;
  href: string;
  cta: string;
  accent: string;
  icon: Icon;
  items: PillarItem[];
};

export const PILLARS: Pillar[] = [
  {
    id: "ai-automation",
    number: "01",
    eyebrow: "AI & Automation",
    title: "AI agents and automations that work while you sleep",
    lead:
      "We build AI agents, chatbots and automated workflows that answer customers, qualify leads and connect your tools, so your team spends time on work that needs people.",
    href: "/services/ai-automation",
    cta: "Explore AI automation",
    accent: "#4f46e5",
    icon: Bot,
    items: [
      {
        title: "AI agents",
        desc: "Agents that handle support questions, book appointments and follow up on leads, trained on your business.",
        icon: Cpu,
        color: "#4f46e5",
      },
      {
        title: "WhatsApp automation",
        desc: "Chatbots, broadcasts, order updates and lead capture on the WhatsApp Business API.",
        icon: FaWhatsapp,
        color: "#25d366",
      },
      {
        title: "Website chatbots",
        desc: "AI chat on your site that answers questions, captures enquiries and hands off to your team.",
        icon: MessageSquare,
        color: "#6d3df2",
      },
      {
        title: "Smart workflows",
        desc: "Forms, CRMs, sheets, email and payments connected so data moves without copy-paste.",
        icon: Workflow,
        color: "#0ea5e9",
      },
    ],
  },
  {
    id: "commerce",
    number: "02",
    eyebrow: "Commerce & Digital Experiences",
    title: "Stores, websites and apps built to convert",
    lead:
      "We design, build and optimise Shopify stores, websites and applications where brand, speed and conversion are planned from the first wireframe.",
    href: "/services/shopify-development",
    cta: "Explore Shopify development",
    accent: "#95bf47",
    icon: ShoppingBag,
    items: [
      {
        title: "Shopify development",
        desc: "Build, customize and optimize high-converting Shopify stores that drive real sales.",
        icon: FaShopify,
        color: "#95bf47",
      },
      {
        title: "Website development",
        desc: "Design and develop modern, fast and conversion-focused websites and web apps.",
        icon: Code2,
        color: "#f97316",
      },
      {
        title: "Mobile applications",
        desc: "Mobile apps planned around your customers and connected to the tools you already use.",
        icon: Smartphone,
        color: "#0ea5e9",
      },
      {
        title: "Speed & conversion",
        desc: "Leaner pages, optimised images and tested checkout improvements to lift orders.",
        icon: LineChart,
        color: "#e0349a",
      },
    ],
  },
  {
    id: "growth",
    number: "03",
    eyebrow: "Marketing & Growth",
    title: "Get found on Google, in AI answers and in the feed",
    lead:
      "Full-funnel campaigns on Google and Meta plus SEO and GEO, planned around your margins and buying intent, with clear tracking from spend to results.",
    href: "/services/performance-marketing",
    cta: "Explore performance marketing",
    accent: "#6d3df2",
    icon: Megaphone,
    items: [
      {
        title: "SEO",
        desc: "On-page, off-page and technical work that grows your presence on Google.",
        icon: Search,
        color: "#4285f4",
      },
      {
        title: "GEO & AEO",
        desc: "Content and entity work that helps AI assistants and answer engines find and cite you.",
        icon: Sparkles,
        color: "#9b3ff0",
      },
      {
        title: "Google & Meta Ads",
        desc: "Search, Performance Max, Facebook and Instagram campaigns for leads and sales.",
        icon: Megaphone,
        color: "#6d3df2",
      },
      {
        title: "Lead generation",
        desc: "Fast landing pages, tracking and reporting on cost per lead, so every rupee can be traced.",
        icon: BarChart3,
        color: "#fdb905",
      },
    ],
  },
];

/*
 * Industries: the sectors of the projects, testimonials and blog guides already on the site.
 * Each links to the service most relevant to it.
 */
export const INDUSTRIES: { name: string; desc: string; icon: Icon; href: string }[] = [
  {
    name: "Healthcare & clinics",
    desc: "Patient enquiries from search, Instagram and WhatsApp booking flows.",
    icon: HeartPulse,
    href: "/services/performance-marketing",
  },
  {
    name: "E-commerce & D2C",
    desc: "Shopify stores, product ads and automated order updates.",
    icon: Store,
    href: "/services/shopify-development",
  },
  {
    name: "Education & coaching",
    desc: "Enrolment campaigns, SEO content and lead follow-up on autopilot.",
    icon: GraduationCap,
    href: "/services/performance-marketing",
  },
  {
    name: "Restaurants & food",
    desc: "Local reach, Google Ads and social content that brings people in.",
    icon: UtensilsCrossed,
    href: "/services/performance-marketing",
  },
  {
    name: "Real estate",
    desc: "Lead generation campaigns and fast follow-up for site visits.",
    icon: Building2,
    href: "/services/performance-marketing",
  },
  {
    name: "SaaS & technology",
    desc: "AI chatbots, support automation and conversion-focused websites.",
    icon: GitBranch,
    href: "/services/ai-automation",
  },
];

/* FAQ answers use only facts already published on the site (services, pricing, contact). */
export const HOME_FAQS: { q: string; a: string }[] = [
  {
    q: "What does BuzingBee do?",
    a: "BuzingBee is a digital marketing and AI agency. We work in three areas: AI & automation (AI agents, WhatsApp automation, chatbots and workflows), commerce & digital experiences (Shopify stores, websites and apps) and marketing & growth (SEO, GEO, Google and Meta Ads, lead generation).",
  },
  {
    q: "Where are you based, and do you work with businesses outside Dhanbad?",
    a: "Our office is at 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007. We work with businesses across India, online and over WhatsApp, phone and video calls.",
  },
  {
    q: "How much does a website cost?",
    a: "Website plans start at ₹9,999. Each plan lists exactly what is included, from pages and hosting to SEO and integrations. See the pricing page for the full comparison, or ask us for a quote for custom work.",
  },
  {
    q: "Can you automate our WhatsApp and customer support?",
    a: "Yes. We set up chatbots, broadcasts, order updates and lead capture on the WhatsApp Business API, and AI agents that answer support questions and hand off to your team when needed.",
  },
  {
    q: "Do you help businesses appear in AI answers like ChatGPT and Google AI Overviews?",
    a: "Yes. Alongside SEO we offer GEO and AEO: clear, well-structured content and consistent business information that AI assistants and answer engines can find and cite.",
  },
  {
    q: "How do we get started?",
    a: "Fill in the form on our contact page, email hello@buzingbee.com or call +91 7360879787. We start with a short call to understand your goals, then share a plan and a quote.",
  },
];

import { pricingPlans, servicePlansByCategory } from "./data";

/* Startup page: combinations of our entry plans. Every price is read from lib/data.ts, so a
   price changed there changes here too and /startup never disagrees with /pricing. */

export type StartupServiceId = "website" | "local" | "social-seo" | "ads" | "whatsapp" | "ai" | "mvp";

export type StartupService = {
  id: StartupServiceId;
  name: string;
  price: number;
  billing: "monthly" | "once";
  points: string[];
};

const starter = (categoryId: string) => {
  const plan = servicePlansByCategory.find((c) => c.id === categoryId)!.plans[0];
  return { price: Number(plan.price.replace(/\D/g, "")), points: plan.features.slice(0, 4) }; // the full list is on /pricing
};
const basic = pricingPlans.find((p) => p.id === "basic")!;

export const STARTUP_SERVICES: StartupService[] = [
  {
    id: "website",
    name: "Business Website",
    price: basic.monthlyPrice,
    billing: "monthly",
    points: [
      "Website with up to 8 pages",
      "1 year free domain and hosting",
      "1 year free maintenance",
      "WhatsApp button and enquiry form",
    ],
  },
  { id: "local", name: "Google Maps & Local", billing: "monthly", ...starter("geo-services") },
  { id: "social-seo", name: "SEO & Social Media", billing: "monthly", ...starter("digital-marketing") },
  { id: "ads", name: "Google or Meta Ads", billing: "monthly", ...starter("advertising") },
  // our entry automation plan (one chatbot / use case), set up on WhatsApp
  {
    id: "whatsapp",
    name: "WhatsApp Automation",
    price: starter("ai-services").price,
    billing: "once",
    points: ["WhatsApp Business API setup", "1 chatbot for common questions", "Automatic lead follow-up"],
  },
  { id: "ai", name: "AI Chatbot & Automation", billing: "once", ...starter("ai-services") },
  { id: "mvp", name: "Web App or MVP", billing: "once", ...starter("web-app-development") },
];

export type StartupCombo = {
  id: string;
  stage: string;
  name: string;
  goal: string;
  bestFor: string;
  services: StartupServiceId[];
  featured?: boolean;
};

export const STARTUP_COMBOS: StartupCombo[] = [
  {
    id: "launch",
    stage: "Stage 1",
    name: "Launch",
    goal: "Get found and look genuine",
    bestFor: "New shops, clinics, cafes and local services",
    services: ["website", "local"],
    featured: true,
  },
  {
    id: "customers",
    stage: "Stage 2",
    name: "First Customers",
    goal: "Bring in steady enquiries",
    bestFor: "Startups ready to sell and D2C brands",
    services: ["website", "social-seo", "ads"],
  },
  {
    id: "automate",
    stage: "Stage 3",
    name: "Grow & Automate",
    goal: "Reply faster and handle more leads",
    bestFor: "Teams that get more enquiries than they can answer",
    services: ["website", "social-seo", "ads", "whatsapp"],
  },
];

/* starting points for "build your own", by type of business */
export const BUSINESS_TYPES: { label: string; services: StartupServiceId[] }[] = [
  { label: "Local shop or clinic", services: ["website", "local"] },
  { label: "Online store", services: ["website", "social-seo", "ads"] },
  { label: "Service or B2B", services: ["website", "social-seo"] },
  { label: "App or SaaS", services: ["mvp", "ads"] },
];

export const pickServices = (ids: StartupServiceId[]) => STARTUP_SERVICES.filter((s) => ids.includes(s.id));

/* off the three ready plans, compared with taking the same services one by one */
export const COMBO_DISCOUNT = 10; // percent

/** Price of a set of services. A set that matches a ready plan gets the discount, wherever it was picked. */
export function comboTotal(ids: StartupServiceId[]) {
  const sum = (billing: StartupService["billing"]) =>
    pickServices(ids).reduce((total, s) => (s.billing === billing ? total + s.price : total), 0);
  const full = { monthly: sum("monthly"), once: sum("once") };
  const isReadyPlan = STARTUP_COMBOS.some((c) => c.services.length === ids.length && c.services.every((id) => ids.includes(id)));
  const off = (n: number) => (isReadyPlan ? Math.round((n * (100 - COMBO_DISCOUNT)) / 100) : n);
  return { monthly: off(full.monthly), once: off(full.once), full, discounted: isReadyPlan };
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The lowest price to begin with: the website on its own. */
export const WEBSITE_FROM = { monthly: basic.monthlyPrice, yearly: basic.yearlyPrice };

/* hero: what usually holds a new, low-budget brand back, and how the plans deal with it */
export const STARTUP_REASONS = [
  {
    title: "Look genuine from day one",
    text: "People check a new name online before they pay. Give them a real website and Google profile to find.",
  },
  {
    title: "Pay only for this stage",
    text: "Begin with one or two services. Add ads and automation later, when the business can carry them.",
  },
  {
    title: "No marketing team needed",
    text: "You run the business. We do the setup, posts and ads, and send a simple report every month.",
  },
];

/* what a customer asks about a brand they have never heard of, in order */
export const CUSTOMER_CHECKS: { service: StartupServiceId; question: string; does: string; need: string }[] = [
  {
    service: "ads",
    question: "Who are they?",
    does: "Sees your post, reel or ad for the first time.",
    need: "Regular posts and small, tested ads",
  },
  {
    service: "local",
    question: "Are they real?",
    does: "Searches your name and reads the reviews.",
    need: "Google Business Profile and a plan to get reviews",
  },
  {
    service: "website",
    question: "Is this right for me?",
    does: "Opens your website to see what you offer.",
    need: "A clear website that works on mobile",
  },
  {
    service: "whatsapp",
    question: "Can I ask something?",
    does: "Sends a message before paying.",
    need: "WhatsApp button now, automatic replies later",
  },
];

export const STARTUP_TIMELINE = [
  {
    when: "Week 1",
    image: "/assets/home/about-team.webp",
    imageAlt: "BuzingBee team planning the first steps with a business owner",
    title: "Understand and plan",
    text: "A call about your business, customers and budget. We agree what gets done first and what to measure.",
  },
  {
    when: "Weeks 2-4",
    image: "/assets/services/website-development-hero.webp",
    imageAlt: "Two team members putting a website together",
    title: "Set up",
    text: "Your website goes live first, 4 days after we have your content. Then Google Business Profile, ad accounts and tracking, as your plan needs.",
  },
  {
    when: "Month 2",
    image: "/assets/services/category-advertising.webp",
    imageAlt: "Marketer launching search, social and video ads",
    title: "Go live and test",
    text: "Posts, SEO work and small ad tests start. You see which message and channel brings enquiries.",
  },
  {
    when: "Month 3",
    image: "/assets/services/seo-hero.webp",
    imageAlt: "Marketer picking out the best performing result",
    title: "Keep what works",
    text: "We stop what is not working, put more into what is, and decide the next step with you.",
  },
];

/* the same rules as our Terms and Refund policy pages, said before anyone pays */
export const STARTUP_TERMS = [
  {
    title: "Ad budget is separate",
    text: "You pay Google and Meta directly. Our fee covers the work: setup, creatives and weekly optimization. Meta also charges for some WhatsApp messages.",
  },
  { title: "GST is extra", text: "Prices are in rupees and do not include GST, which is added on the invoice where it applies." },
  {
    title: "Stop with 15 days' notice",
    text: "Monthly plans run month to month. Tell us 15 days before your next billing date and you are not charged again.",
  },
  { title: "Your work is yours", text: "Once paid in full, you own the website design, content and creatives we make for you." },
  { title: "A report every month", text: "What we did, what it brought in and what comes next, in plain language." },
  { title: "No false promises", text: "Nobody can guarantee rankings or sales. We show you the numbers and improve on them." },
];

export const STARTUP_FAQS = [
  {
    q: "My budget is very small. What should I start with?",
    a: `Take one service, not a full plan. The website alone is ${rupees(basic.monthlyPrice)} a month, or ${rupees(basic.yearlyPrice)} if you pay for the year, which costs much less overall. Add Google, social media or ads when the business can pay for them.`,
  },
  {
    q: "Which startup plan should I choose first?",
    a: "If you do not have a website or a Google Business Profile yet, start with Launch. If those are ready and you need enquiries, choose First Customers. If you are not sure, tell us about your business and we will suggest the smallest plan that fits.",
  },
  {
    q: "How much should I keep aside for ads?",
    a: "The ad budget is separate from our fee and there is no fixed minimum from Google or Meta. The right amount depends on your city, industry and what a click costs there. We suggest a test budget on the first call, before you commit to anything.",
  },
  { q: "Can I change my plan later?", a: "Yes. You can add a service, remove one or move to a bigger plan from the next billing month." },
  {
    q: "Is the website a one-time payment?",
    a: `The Basic website plan is ${rupees(basic.monthlyPrice)} a month or ${rupees(basic.yearlyPrice)} a year. A web app or MVP is a one-time project, starting at ${rupees(STARTUP_SERVICES.find((s) => s.id === "mvp")!.price)}.`,
  },
  {
    q: "I already have a website. Can I take only marketing?",
    a: "Yes. Use Build your own plan on this page and leave the website out. We will check your current site first and tell you if something needs fixing before ads start.",
  },
  {
    q: "How soon will I get results?",
    a: "Ads can bring enquiries soon after they go live, while SEO usually takes several months. Results depend on your industry, budget and competition, so we do not promise fixed numbers.",
  },
];

// Text of the About page.
import {
  FaBullhorn,
  FaBullseye,
  FaChartLine,
  FaCode,
  FaComments,
  FaEye,
  FaGraduationCap,
  FaHandshake,
  FaLightbulb,
  FaMagnifyingGlassChart,
  FaPalette,
  FaRobot,
  FaUserCheck,
} from "react-icons/fa6";
import type { ServiceIcon } from "@/components/IconTile";

type Card = ServiceIcon & { title: string; desc: string };

export const ABOUT_HERO = {
  title: "About BuzingBee – Your Digital Marketing & AI Partner in India",
  paragraphs: [
    "BuzingBee is a digital marketing and AI agency based in Dhanbad, working with startups, small businesses and established brands across India.",
    "We started with a simple belief: a business deserves a partner who understands its goals, not just a vendor who sells a service. Too many businesses juggle one agency for ads, another for the website and someone else for design.",
    "So we brought marketing, ads, SEO, branding, websites and AI automation under one roof, planned together around your business.",
  ],
  closing: "One Team. One Strategy. Endless Possibilities.",
  highlights: ["Clients Across India", "AI-Powered Solutions", "One Expert Team", "Focused on Growth"],
};

export const MISSION_VISION: Card[] = [
  {
    title: "Our Mission",
    icon: FaBullseye,
    color: "#ef4444",
    desc: "To help businesses across India grow with smart digital marketing, creative work and the right technology, so more people know them, more customers choose them and their growth lasts.",
  },
  {
    title: "Our Vision",
    icon: FaEye,
    color: "#6d3df2",
    desc: "To become a trusted digital marketing and AI growth partner in India, helping every business we work with reach its full potential.",
  },
];

export const CORE_VALUES: Card[] = [
  { title: "Your Goals First", icon: FaUserCheck, color: "#6d3df2", desc: "We learn your business, customers and competitors before we suggest anything." },
  { title: "Honest Communication", icon: FaComments, color: "#0ea5e9", desc: "Clear expectations, regular updates and ethical marketing. No unrealistic promises." },
  { title: "Decisions From Data", icon: FaChartLine, color: "#22c55e", desc: "We track enquiries and customers, not only likes, and improve from what the numbers show." },
  { title: "Creative Thinking", icon: FaLightbulb, color: "#f97316", desc: "Fresh ideas that help your business stand out from others in your market." },
  { title: "Always Learning", icon: FaGraduationCap, color: "#e0349a", desc: "We keep up with new tools, AI and changing customer habits, so your marketing does too." },
  { title: "Long-Term Partnership", icon: FaHandshake, color: "#14b8a6", desc: "We build relationships on trust and steady effort, and grow along with you." },
];

// `photo`: a square picture in public/team; the initials show until there is one
export const TEAM: { name: string; role: string; desc: string; photo?: string }[] = [
  { name: "Ritik Modak", role: "Marketing Head", desc: "Leads marketing strategy, ads and SEO that bring in new customers." },
  { name: "Rahul Srivastava", role: "Web Development Head", desc: "Leads websites and digital products that are fast and easy to use." },
  { name: "Anshu Kumar", role: "Business Development & Operations", desc: "Looks after clients and partners, and keeps every project on track." },
  { name: "Sunny", role: "Social Media Marketing Manager", desc: "Plans content and campaigns that keep your audience engaged." },
];

export const ABOUT_SERVICES: (Card & { href: string })[] = [
  { title: "Marketing & Ads", icon: FaBullhorn, color: "#6d3df2", href: "/services/performance-marketing", desc: "Google Ads, Meta Ads and lead generation." },
  { title: "SEO, AEO & GEO", icon: FaMagnifyingGlassChart, color: "#4285f4", href: "/services/seo", desc: "Get found on Google and in AI answers." },
  { title: "Websites & Stores", icon: FaCode, color: "#14b8a6", href: "/services/website-development", desc: "Websites and online stores built to sell." },
  { title: "AI & Automation", icon: FaRobot, color: "#4f46e5", href: "/services/ai-automation", desc: "Chatbots, AI agents and WhatsApp automation." },
  { title: "Branding & Design", icon: FaPalette, color: "#e0349a", href: "/services", desc: "A brand identity people remember." },
];

export const ABOUT_STEPS = [
  { title: "Understand", desc: "We learn about your business, customers, competitors and what you have online today." },
  { title: "Plan", desc: "We research your market and make a growth plan for your goals and budget." },
  { title: "Build & Launch", desc: "We create the content, ads, website and tools, then take them live." },
  { title: "Improve & Grow", desc: "We measure results, fix what is not working and do more of what is." },
];

export const ABOUT_AI = {
  title: "AI Makes Us Faster. People Make It Right.",
  lead: "We use AI tools every day, but we do not depend on them. Our team makes the decisions.",
  points: [
    { title: "Faster research", desc: "AI helps us study your market and competitors in less time." },
    { title: "Faster development", desc: "AI speeds up routine coding, so a business website of up to 8 pages is live in 4 days once we have your content." },
    { title: "Checked by people", desc: "Our developers and marketers plan, review and test the work." },
  ],
};

export const ABOUT_FAQS = [
  { q: "Where is BuzingBee based?", a: "Our office is in Dhanbad, Jharkhand. We work with businesses all over India." },
  { q: "Do you work with businesses outside Dhanbad?", a: "Yes. We work with clients across India over calls, video meetings and WhatsApp, so your city does not matter." },
  { q: "What makes BuzingBee different from other agencies?", a: "Marketing, branding, websites and AI automation are handled by one team. Everything follows one plan, and you do not have to coordinate between different vendors." },
  { q: "Do you work with startups and small businesses?", a: "Yes. We plan the work around your goals, budget, industry and stage of growth." },
  { q: "Do you use AI in your work?", a: "Yes. AI tools help us research and code faster. Our own team plans the work, makes the decisions and reviews the result." },
  { q: "Do you guarantee growth or Google rankings?", a: "No, and no honest agency can. Results depend on competition, budget, your market and your offer. We commit to careful work, clear reports and constant improvement." },
  { q: "How can I start working with BuzingBee?", a: "Ask for a free audit on this website or contact us. We will understand what you need and suggest where to begin." },
];

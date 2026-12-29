// Icons and platform logos for the cards on /services.
import {
  FaArrowTrendUp,
  FaArrowsRotate,
  FaBagShopping,
  FaBullhorn,
  FaChartLine,
  FaCode,
  FaComments,
  FaCubes,
  FaEnvelopeOpenText,
  FaGavel,
  FaHashtag,
  FaLaptopCode,
  FaLocationDot,
  FaMagnifyingGlassChart,
  FaMagnifyingGlassDollar,
  FaMapLocationDot,
  FaMicrophoneLines,
  FaMicrosoft,
  FaMobileScreenButton,
  FaPenNib,
  FaPhotoFilm,
  FaPlug,
  FaRobot,
  FaStore,
  FaUsers,
  FaWandMagicSparkles,
  FaWhatsapp,
} from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import {
  SiFacebook,
  SiFlutter,
  SiGmail,
  SiGoogleads,
  SiGoogleanalytics,
  SiGooglegemini,
  SiGooglemaps,
  SiGooglesearchconsole,
  SiHubspot,
  SiInstagram,
  SiLinkedin,
  SiMagento,
  SiMeta,
  SiNextdotjs,
  SiNodedotjs,
  SiOpenai,
  SiPerplexity,
  SiReact,
  SiShopify,
  SiWoocommerce,
  SiWordpress,
  SiYoutube,
  SiZapier,
} from "react-icons/si";
import type { ServiceIcon } from "@/components/IconTile";
import type { BrandLogo } from "@/lib/home";

/** Service page links, by slug. Services also in the navbar menu keep the icon and colour they have there. */
export const PAGE_ICONS: Record<string, ServiceIcon> = {
  "shopify-development": { icon: SiShopify, color: "#95bf47" },
  "performance-marketing": { icon: FaBullhorn, color: "#6d3df2" },
  "ai-automation": { icon: FaRobot, color: "#4f46e5" },
  "whatsapp-automation": { icon: FaWhatsapp, color: "#25d366" },
  seo: { icon: FaMagnifyingGlassChart, color: "#4285f4" },
  "ai-seo-geo": { icon: FaWandMagicSparkles, color: "#a855f7" },
  "social-media-marketing": { icon: FaHashtag, color: "#e0349a" },
  "website-development": { icon: FaCode, color: "#14b8a6" },
  "digital-marketing-agency-dhanbad": { icon: FaLocationDot, color: "#ef4444" },
  "website-development-company-dhanbad": { icon: FaLaptopCode, color: "#0ea5e9" },
};

const google: BrandLogo = { name: "Google", icon: FcGoogle };
const searchConsole: BrandLogo = { name: "Google Search Console", icon: SiGooglesearchconsole, color: "#458cf5" };
const maps: BrandLogo = { name: "Google Maps", icon: SiGooglemaps, color: "#34a853" };
const googleAds: BrandLogo = { name: "Google Ads", icon: SiGoogleads, color: "#4285f4" };
const analytics: BrandLogo = { name: "Google Analytics", icon: SiGoogleanalytics, color: "#e37400" };
const gmail: BrandLogo = { name: "Gmail", icon: SiGmail, color: "#ea4335" };
const microsoft: BrandLogo = { name: "Microsoft (Bing) Ads", icon: FaMicrosoft, color: "#00a4ef" };
const meta: BrandLogo = { name: "Meta", icon: SiMeta, color: "#0081fb" };
const instagram: BrandLogo = { name: "Instagram", icon: SiInstagram, color: "#e4405f" };
const facebook: BrandLogo = { name: "Facebook", icon: SiFacebook, color: "#0866ff" };
const linkedin: BrandLogo = { name: "LinkedIn", icon: SiLinkedin, color: "#0a66c2" };
const youtube: BrandLogo = { name: "YouTube", icon: SiYoutube, color: "#ff0000" };
const whatsapp: BrandLogo = { name: "WhatsApp", icon: FaWhatsapp, color: "#25d366" };
const wordpress: BrandLogo = { name: "WordPress", icon: SiWordpress, color: "#21759b" };
const shopify: BrandLogo = { name: "Shopify", icon: SiShopify, color: "#7ab55c" };
const magento: BrandLogo = { name: "Magento", icon: SiMagento, color: "#ee672f" };
const woocommerce: BrandLogo = { name: "WooCommerce", icon: SiWoocommerce, color: "#96588a" };
const react: BrandLogo = { name: "React", icon: SiReact, color: "#149eca" };
const reactNative: BrandLogo = { ...react, name: "React Native" };
const nextjs: BrandLogo = { name: "Next.js", icon: SiNextdotjs };
const nodejs: BrandLogo = { name: "Node.js", icon: SiNodedotjs, color: "#5fa04e" };
const flutter: BrandLogo = { name: "Flutter", icon: SiFlutter, color: "#02569b" };
const chatgpt: BrandLogo = { name: "ChatGPT", icon: SiOpenai };
const gemini: BrandLogo = { name: "Gemini", icon: SiGooglegemini, color: "#8e75b2" };
const perplexity: BrandLogo = { name: "Perplexity", icon: SiPerplexity, color: "#1fb8cd" };
const hubspot: BrandLogo = { name: "HubSpot", icon: SiHubspot, color: "#ff7a59" };
const zapier: BrandLogo = { name: "Zapier", icon: SiZapier, color: "#ff4f00" };

/** The cards under each tab, by title (serviceCategories in lib/data.ts), with the platforms each one works on. */
export const CARD_ICONS: Record<string, ServiceIcon & { logos: BrandLogo[] }> = {
  "Search Engine Optimization (SEO)": { icon: FaMagnifyingGlassChart, color: "#4285f4", logos: [google, searchConsole, analytics] },
  "Content Marketing": { icon: FaPenNib, color: "#f97316", logos: [wordpress, youtube, instagram] },
  "Social Media Marketing (SMM)": { icon: FaHashtag, color: "#e0349a", logos: [facebook, instagram, linkedin, youtube] },
  "Email & SMS Marketing": { icon: FaEnvelopeOpenText, color: "#0ea5e9", logos: [gmail, whatsapp] },
  "Influencer & Affiliate Marketing": { icon: FaUsers, color: "#a855f7", logos: [instagram, youtube] },
  "Conversion Rate Optimization (CRO)": { icon: FaArrowTrendUp, color: "#22c55e", logos: [analytics] },

  "Website Development": { icon: FaCode, color: "#14b8a6", logos: [wordpress, react, nextjs] },
  "Mobile App Development": { icon: FaMobileScreenButton, color: "#6d3df2", logos: [flutter, reactNative] },
  "Shopify Development": { icon: FaStore, color: "#5e8e3e", logos: [shopify] },
  "E-commerce Development": { icon: FaBagShopping, color: "#f97316", logos: [shopify, magento, woocommerce] },
  "Web Application Development": { icon: FaCubes, color: "#4f46e5", logos: [react, nextjs, nodejs] },
  "API Development & Integration": { icon: FaPlug, color: "#0ea5e9", logos: [zapier, hubspot] },

  "Search Engine Marketing (SEM/PPC)": { icon: FaMagnifyingGlassDollar, color: "#4285f4", logos: [googleAds, microsoft] },
  "Social Media Advertising": { icon: FaBullhorn, color: "#6d3df2", logos: [meta, linkedin, youtube] },
  "Display & Video Advertising": { icon: FaPhotoFilm, color: "#ef4444", logos: [googleAds, youtube] },
  "Shopping Ads": { icon: FaBagShopping, color: "#f97316", logos: [googleAds, meta] },
  "Retargeting Ads": { icon: FaArrowsRotate, color: "#14b8a6", logos: [googleAds, meta] },

  "AI-Assisted SEO": { icon: FaMagnifyingGlassChart, color: "#4285f4", logos: [google, chatgpt] },
  "AI Content Generation": { icon: FaWandMagicSparkles, color: "#a855f7", logos: [chatgpt, gemini] },
  "Predictive Analytics": { icon: FaChartLine, color: "#22c55e", logos: [analytics] },
  "AI Chatbots & Conversational Marketing": { icon: FaComments, color: "#0ea5e9", logos: [whatsapp, chatgpt] },
  "Automated Bidding": { icon: FaGavel, color: "#f97316", logos: [googleAds, meta] },

  "Generative Engine Optimization (GEO)": { icon: FaRobot, color: "#4f46e5", logos: [chatgpt, gemini, perplexity] },
  "Local SEO & GEO-Targeting": { icon: FaMapLocationDot, color: "#22c55e", logos: [google, maps] },
  "Location-Based Advertising": { icon: FaLocationDot, color: "#ef4444", logos: [googleAds, maps] },
  "AEO (Answer Engine Optimization)": { icon: FaMicrophoneLines, color: "#e0349a", logos: [google, chatgpt, gemini] },
};

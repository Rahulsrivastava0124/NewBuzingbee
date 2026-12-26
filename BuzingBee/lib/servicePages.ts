// Content for the dedicated service landing pages at /services/<slug>.
// Each page has its own title, description and URL so search engines can list it
// on its own (and pick it as a sitelink under the main BuzingBee result).

export type ServicePage = {
  slug: string;
  /** hero picture; defaults to public/assets/services/<slug>-hero.webp */
  image?: string;
  /** alt text for the hero picture */
  imageAlt: string;
  /** short name, used in menus, footer and breadcrumbs */
  name: string;
  /** <title> (the site template adds " | BuzingBee") */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  heading: string;
  intro: string;
  offerings: { title: string; desc: string }[];
  process: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  /** where the service is offered, for the Service schema; defaults to India */
  areaServed?: { type: "City" | "Country"; name: string };
};

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: "shopify-development",
    imageAlt: "Boutique owner packing an order beside her online store on a laptop and phone",
    name: "Shopify Stores",
    metaTitle: "Shopify Store Development Agency",
    metaDescription:
      "BuzingBee builds, customises and optimises Shopify stores that convert: theme design, custom sections, apps, migrations, speed and conversion optimisation.",
    keywords: [
      "shopify store development",
      "shopify development agency",
      "shopify website design",
      "shopify theme customization",
      "shopify store setup india",
      "ecommerce website development",
      "shopify conversion optimization",
    ],
    eyebrow: "Shopify Stores",
    heading: "Shopify stores built to sell",
    intro:
      "We design, build and optimise Shopify stores where brand, speed and conversion are planned from the first wireframe, so more of your visitors become customers.",
    offerings: [
      {
        title: "New Shopify store setup",
        desc: "Store setup, theme design, product and collection structure, payments, shipping and taxes, ready to launch.",
      },
      {
        title: "Theme customisation",
        desc: "Custom sections, landing pages and product templates that match your brand instead of a stock theme.",
      },
      {
        title: "Migration to Shopify",
        desc: "Move from WooCommerce, Wix or a custom site with products, customers and SEO redirects carried over.",
      },
      {
        title: "Apps & integrations",
        desc: "Reviews, subscriptions, WhatsApp, shipping, accounting and marketing tools connected and configured.",
      },
      {
        title: "Speed & Core Web Vitals",
        desc: "Leaner themes, optimised images and fewer scripts for faster pages and better search rankings.",
      },
      {
        title: "Conversion rate optimisation",
        desc: "Product pages, cart and checkout improvements, tested to lift orders and average order value.",
      },
    ],
    process: [
      { title: "Discover", desc: "We study your products, customers and competitors and agree the goals for the store." },
      { title: "Design", desc: "Wireframes and designs for the home, collection, product and cart pages." },
      { title: "Build", desc: "Theme development, apps, content and tracking set up and tested on every device." },
      { title: "Launch & grow", desc: "Go live, then keep improving speed and conversion with real store data." },
    ],
    faqs: [
      {
        q: "How long does it take to build a Shopify store?",
        a: "A standard store usually takes 2 to 4 weeks. Larger catalogues, custom features or migrations can take longer; we share a timeline after the first call.",
      },
      {
        q: "Can you redesign my existing Shopify store?",
        a: "Yes. We can refresh the design, rebuild key templates or improve speed and conversion without starting from scratch.",
      },
      {
        q: "Do you help after the store goes live?",
        a: "Yes. We offer ongoing support, updates, performance marketing and conversion optimisation for live stores.",
      },
    ],
  },
  {
    slug: "performance-marketing",
    imageAlt: "Marketer showing how search, social and video ads turn into leads and sales",
    name: "Performance Marketing",
    metaTitle: "Performance Marketing Agency: Google & Meta Ads",
    metaDescription:
      "Performance marketing by BuzingBee: Google Ads, Meta Ads, creatives, tracking and conversion optimisation, judged on leads and revenue, not clicks.",
    keywords: [
      "performance marketing agency",
      "google ads agency",
      "meta ads agency",
      "facebook ads agency",
      "ppc management services",
      "lead generation ads",
      "ecommerce ads agency",
    ],
    eyebrow: "Performance Marketing",
    heading: "Ads that bring leads and sales, not just clicks",
    intro:
      "Full-funnel campaigns on Google and Meta, planned around your margins and buying intent, with clear tracking so every rupee of spend can be traced to results.",
    offerings: [
      {
        title: "Google Ads",
        desc: "Search, Performance Max, Shopping and YouTube campaigns aimed at people already looking for you.",
      },
      {
        title: "Meta Ads",
        desc: "Facebook and Instagram campaigns for awareness, leads and sales, with audiences that keep improving.",
      },
      {
        title: "Creative strategy",
        desc: "Hooks, scripts, statics and UGC-style videos tested to find the messages that sell.",
      },
      {
        title: "Landing pages",
        desc: "Fast, focused pages built to turn ad clicks into enquiries and orders.",
      },
      {
        title: "Tracking & attribution",
        desc: "Pixels, conversion APIs and server-side tracking so reports match real leads and purchases.",
      },
      {
        title: "Reporting",
        desc: "Simple reports on cost per lead, ROAS and revenue, with the next steps we recommend.",
      },
    ],
    process: [
      { title: "Audit", desc: "We review your current ads, tracking, offers and landing pages." },
      { title: "Plan", desc: "Channels, budgets, audiences and creatives mapped to your targets." },
      { title: "Launch", desc: "Campaigns go live with tracking checked end to end." },
      { title: "Optimise & scale", desc: "Weekly testing of creatives, audiences and bids; budget moves to what works." },
    ],
    faqs: [
      {
        q: "What budget do I need to start running ads?",
        a: "It depends on your goals and market. We suggest a starting budget after the audit so there is enough data to learn and optimise.",
      },
      {
        q: "Which platforms do you manage?",
        a: "Mainly Google Ads (Search, Performance Max, Shopping, YouTube) and Meta Ads (Facebook and Instagram).",
      },
      {
        q: "How soon will I see results?",
        a: "Campaigns start collecting data from day one. Most accounts need a few weeks of testing before results become steady.",
      },
    ],
  },
  {
    slug: "ai-automation",
    imageAlt: "AI agent replying to customers and moving leads into a CRM automatically at night",
    name: "AI Automation",
    metaTitle: "AI Automation Services: AI Agents, Chatbots & WhatsApp",
    metaDescription:
      "BuzingBee builds AI agents, chatbots, WhatsApp automation and workflow automation that handle support, sales and operations 24/7, so you scale without extra headcount.",
    keywords: [
      "ai automation services",
      "ai agents for business",
      "ai chatbot development",
      "whatsapp automation",
      "whatsapp chatbot",
      "business process automation",
      "crm automation",
      "lead generation automation",
    ],
    eyebrow: "Automation Products & Services",
    heading: "AI agents and automation that work 24/7",
    intro:
      "We build AI agents, chatbots and automated workflows that answer customers, qualify leads and connect your tools, so your team spends time on work that needs people.",
    offerings: [
      {
        title: "AI agents",
        desc: "Agents that handle support questions, book appointments and follow up on leads, trained on your business.",
      },
      {
        title: "WhatsApp automation",
        desc: "Chatbots, broadcasts, order updates and lead capture on the WhatsApp Business API.",
      },
      {
        title: "Website chatbots",
        desc: "AI chat on your site that answers questions, captures enquiries and hands off to your team.",
      },
      {
        title: "Workflow automation",
        desc: "Forms, CRMs, sheets, email and payments connected so data moves without copy-paste.",
      },
      {
        title: "CRM & lead automation",
        desc: "Leads routed, scored and followed up automatically, with alerts for your sales team.",
      },
      {
        title: "Custom AI tools",
        desc: "Internal tools for documents, reports and content, built around how your team works.",
      },
    ],
    process: [
      { title: "Map", desc: "We find the repetitive tasks that cost your team the most time." },
      { title: "Design", desc: "Conversation flows, integrations and hand-off rules agreed with you." },
      { title: "Build", desc: "Agents and automations built, connected and tested with real scenarios." },
      { title: "Run & improve", desc: "We monitor results and keep improving answers and workflows." },
    ],
    faqs: [
      {
        q: "What can be automated in my business?",
        a: "Common starting points are customer support questions, lead capture and follow-up, appointment booking, order updates and moving data between tools.",
      },
      {
        q: "Do you work with the WhatsApp Business API?",
        a: "Yes. We set up WhatsApp Business API automation for chatbots, notifications and lead capture.",
      },
      {
        q: "Will the AI agent replace my team?",
        a: "No. It handles repetitive conversations and tasks, and hands complex or sensitive cases to your team.",
      },
    ],
  },
  {
    slug: "whatsapp-automation",
    image: "/assets/home/pillar-ai-automation.webp",
    imageAlt: "WhatsApp chatbot replying to a customer and saving the enquiry in a CRM",
    name: "WhatsApp Automation",
    metaTitle: "WhatsApp Automation Services in India: Chatbot & API",
    metaDescription:
      "WhatsApp automation for Indian businesses: chatbots, instant replies, lead follow-ups, order updates and broadcasts on the WhatsApp Business API.",
    keywords: [
      "whatsapp automation",
      "whatsapp automation services in india",
      "whatsapp business api setup",
      "whatsapp chatbot for business",
      "whatsapp broadcast service",
      "whatsapp crm integration",
      "whatsapp lead follow up",
    ],
    eyebrow: "WhatsApp Business API",
    heading: "WhatsApp automation that replies in seconds",
    intro:
      "Customers message on WhatsApp and expect a quick answer. We set up chatbots, follow-ups and updates on the WhatsApp Business API, so enquiries get a reply even when your team is busy or closed.",
    offerings: [
      {
        title: "WhatsApp chatbot",
        desc: "Answers common questions, shares prices or brochures and passes the chat to your team when a person is needed.",
      },
      {
        title: "Business API setup",
        desc: "Number registration, business verification steps, message templates and opt-ins, handled with you.",
      },
      {
        title: "Lead capture & follow-up",
        desc: "Leads from ads, your website and forms get a WhatsApp message straight away, then planned reminders.",
      },
      {
        title: "Broadcast campaigns",
        desc: "Offers and announcements sent to customers who agreed to hear from you, split by interest or past orders.",
      },
      {
        title: "Order & booking updates",
        desc: "Confirmations, payment reminders, delivery status and appointment alerts sent automatically.",
      },
      {
        title: "CRM & tool integration",
        desc: "Chats and leads connected to your CRM, Google Sheets, Shopify store or booking system.",
      },
    ],
    process: [
      { title: "Plan", desc: "We list the questions customers ask most and the messages your team sends every day." },
      { title: "Set up", desc: "Business API number, templates and opt-ins prepared and sent for approval." },
      { title: "Build & test", desc: "Chat flows and integrations built, then tested with real customer questions." },
      { title: "Improve", desc: "We read where chats get stuck and fix the replies, timing and hand-off." },
    ],
    faqs: [
      {
        q: "What is the difference between the WhatsApp Business app and the API?",
        a: "The app suits a small team replying by hand, with basic quick replies. The API is for chatbots, automatic messages, several team members and connections to your CRM or store.",
      },
      {
        q: "Will my number get blocked for sending broadcasts?",
        a: "The risk is low when you use the official API, message only people who opted in and keep messages useful. We do not use unofficial bulk-sending tools, because they can get a number banned.",
      },
      {
        q: "Does WhatsApp charge for messages?",
        a: "Yes. Meta charges for certain business messages, and the rate depends on the message type and country. We explain these charges separately from our setup fee before you start.",
      },
      {
        q: "Can my team still reply to customers personally?",
        a: "Yes. The chatbot handles repeated questions and passes the chat to your team whenever a customer asks for a person or the question is complex.",
      },
    ],
  },
  {
    slug: "seo",
    imageAlt: "SEO specialist moving a website to the top of the search results",
    name: "SEO Services",
    metaTitle: "SEO Services in India: Rank Higher on Google",
    metaDescription:
      "SEO services by BuzingBee: technical SEO, keyword research, on-page optimisation, content and local SEO that bring more enquiries from Google search.",
    keywords: [
      "seo services",
      "seo agency india",
      "seo company",
      "local seo services",
      "technical seo audit",
      "on page seo",
      "seo for small business",
    ],
    eyebrow: "Search Engine Optimisation",
    heading: "SEO services that bring enquiries from Google",
    intro:
      "We fix what stops Google from ranking your site, target the searches your customers really make, and build pages that answer them, then report on the traffic and enquiries it brings in.",
    offerings: [
      {
        title: "SEO audit",
        desc: "A full check of indexing, speed, structure, content and links, with a prioritised list of fixes.",
      },
      {
        title: "Technical SEO",
        desc: "Crawlability, sitemaps, redirects, Core Web Vitals, structured data and mobile issues fixed.",
      },
      {
        title: "Keyword research",
        desc: "The searches your buyers use, grouped by intent, so every page targets something worth ranking for.",
      },
      {
        title: "On-page optimisation",
        desc: "Titles, descriptions, headings, internal links and copy improved page by page.",
      },
      {
        title: "Content strategy",
        desc: "Service pages, guides and blog posts planned around questions your customers ask.",
      },
      {
        title: "Local SEO",
        desc: "Google Business Profile, local pages, reviews and consistent business details for map results.",
      },
    ],
    process: [
      { title: "Audit", desc: "We review your site, rankings, competitors and Search Console data." },
      { title: "Plan", desc: "Keywords, pages and fixes ranked by how much they can move results." },
      { title: "Fix & publish", desc: "Technical fixes, page improvements and new content go live." },
      { title: "Measure", desc: "Monthly reports on rankings, traffic and enquiries, with the next steps." },
    ],
    faqs: [
      {
        q: "How long does SEO take to show results?",
        a: "Technical fixes can help within weeks, but steady ranking gains usually take three to six months, depending on your competition and how much work the site needs.",
      },
      {
        q: "Do you guarantee first-page rankings?",
        a: "No. Nobody controls Google's rankings, so we don't promise positions. We commit to the work, report on it every month and show what it changes.",
      },
      {
        q: "Do you do local SEO for businesses in one city?",
        a: "Yes. We optimise your Google Business Profile, local pages and listings so you show up for searches near you.",
      },
    ],
  },
  {
    slug: "ai-seo-geo",
    imageAlt: "AI assistant recommending a local business in its answer, with sources cited",
    name: "AI SEO & GEO",
    metaTitle: "AI SEO & GEO: Get Cited by ChatGPT and Google AI",
    metaDescription:
      "Generative Engine Optimization (GEO) and AI SEO by BuzingBee: help ChatGPT, Gemini, Perplexity and Google AI Overviews find, trust and cite your business.",
    keywords: [
      "generative engine optimization",
      "geo services",
      "ai seo",
      "llm seo",
      "answer engine optimization",
      "rank on chatgpt",
      "google ai overviews optimization",
    ],
    eyebrow: "Generative Engine Optimization",
    heading: "Get your business recommended by AI search",
    intro:
      "More buyers now ask ChatGPT, Gemini, Perplexity or Google's AI Overviews before they search. We make your business easy for these tools to find, understand and cite.",
    offerings: [
      {
        title: "AI visibility audit",
        desc: "We check how AI assistants describe your business and competitors today, and where you are missing.",
      },
      {
        title: "Answer-first content",
        desc: "Pages that answer real buyer questions clearly, in a form AI tools can quote.",
      },
      {
        title: "Structured data",
        desc: "Schema for your organisation, services, FAQs and articles, so machines read your facts correctly.",
      },
      {
        title: "Entity consistency",
        desc: "The same name, address, contact details and descriptions across your site and listings.",
      },
      {
        title: "AI crawler access",
        desc: "robots.txt and llms.txt set up so AI crawlers can read the pages you want cited.",
      },
      {
        title: "Mentions & citations",
        desc: "Listings, reviews and third-party mentions that AI tools use to decide who to recommend.",
      },
    ],
    process: [
      { title: "Test", desc: "We ask the AI tools your buyers use about your market and record the answers." },
      { title: "Fix the basics", desc: "Crawler access, structured data and consistent business facts." },
      { title: "Build answers", desc: "Content that answers the questions you want to be cited for." },
      { title: "Re-test", desc: "We repeat the same questions each month and report what changed." },
    ],
    faqs: [
      {
        q: "What is Generative Engine Optimization (GEO)?",
        a: "GEO is the work of making your business easy for AI tools such as ChatGPT, Gemini, Perplexity and Google AI Overviews to find, trust and mention in their answers.",
      },
      {
        q: "Is GEO different from SEO?",
        a: "They overlap. Good SEO is the base, but GEO puts more weight on clear answers, consistent facts about your business and mentions on other trusted sites.",
      },
      {
        q: "Can you guarantee ChatGPT will recommend my business?",
        a: "No. AI answers change and no one controls them. We improve the signals these tools rely on and track how often you are mentioned over time.",
      },
    ],
  },
  {
    slug: "social-media-marketing",
    imageAlt: "Content creator filming a reel while a teammate plans the content calendar",
    name: "Social Media Marketing",
    metaTitle: "Social Media Marketing Agency: Instagram, Facebook & More",
    metaDescription:
      "Social media marketing by BuzingBee: strategy, content calendars, Reels, posts, community management and paid social that grow followers into customers.",
    keywords: [
      "social media marketing agency",
      "social media marketing services",
      "instagram marketing agency",
      "social media management",
      "reels marketing",
      "facebook marketing agency",
      "linkedin marketing",
    ],
    eyebrow: "Social Media Marketing",
    heading: "Social media that turns followers into customers",
    intro:
      "We plan, create and run your Instagram, Facebook, LinkedIn and YouTube presence, with content built around what your customers care about and a clear path from post to enquiry.",
    offerings: [
      {
        title: "Social media strategy",
        desc: "Which platforms to use, what to post and how often, based on your audience and goals.",
      },
      {
        title: "Content calendar",
        desc: "A monthly plan of posts, carousels and stories, agreed with you before anything goes out.",
      },
      {
        title: "Reels & short video",
        desc: "Scripts, shoots and edits for Reels and Shorts that hook viewers in the first seconds.",
      },
      {
        title: "Community management",
        desc: "Replies to comments and messages, so interested people get answers quickly.",
      },
      {
        title: "Paid social",
        desc: "Boosts and Meta ad campaigns to reach new people and bring in leads.",
      },
      {
        title: "Personal branding",
        desc: "Profiles and content for founders, doctors and professionals who want to be known for their expertise.",
      },
    ],
    process: [
      { title: "Understand", desc: "We learn your audience, competitors and what makes your business different." },
      { title: "Plan", desc: "Content pillars, formats and a monthly calendar." },
      { title: "Create & post", desc: "Design, video and copy produced, approved and published on schedule." },
      { title: "Review", desc: "Monthly reports on reach, engagement and enquiries, and what to change." },
    ],
    faqs: [
      {
        q: "Which social media platforms do you manage?",
        a: "Mainly Instagram, Facebook, LinkedIn and YouTube. We recommend the ones where your customers spend time.",
      },
      {
        q: "Do you shoot videos and Reels?",
        a: "Yes. We write scripts, guide or handle shoots and edit Reels and short videos for you.",
      },
      {
        q: "How do you measure social media results?",
        a: "Beyond likes and followers, we track profile visits, messages, link clicks and the enquiries that come from social media.",
      },
    ],
  },
  {
    slug: "website-development",
    imageAlt: "Designer and developer building a fast business website for desktop and mobile",
    name: "Website Development",
    metaTitle: "Website Development Company: Fast, SEO-Ready Websites",
    metaDescription:
      "Website design and development by BuzingBee: fast, mobile-first business websites, landing pages and web apps, built SEO-ready with domain, hosting and support.",
    keywords: [
      "website development company",
      "website design company india",
      "business website development",
      "web development agency",
      "landing page design",
      "web app development",
      "wordpress website development",
    ],
    eyebrow: "Website Development",
    heading: "Websites built to load fast and win customers",
    intro:
      "We design and build business websites, landing pages and web apps that load quickly on any phone, are ready for search engines from day one, and make it easy for visitors to contact you.",
    offerings: [
      {
        title: "Business websites",
        desc: "Company and service websites with clear pages, contact forms and WhatsApp buttons.",
      },
      {
        title: "Landing pages",
        desc: "Focused pages for ads and campaigns, built to turn visitors into enquiries.",
      },
      {
        title: "Web apps",
        desc: "Custom dashboards, portals and booking systems built around how your business works.",
      },
      {
        title: "E-commerce",
        desc: "Online stores on Shopify or custom builds, with payments, shipping and inventory set up.",
      },
      {
        title: "SEO-ready build",
        desc: "Fast pages, clean structure, titles, sitemaps and structured data included from the start.",
      },
      {
        title: "Hosting & support",
        desc: "Domain, hosting, backups, security updates and changes after launch.",
      },
    ],
    process: [
      { title: "Discover", desc: "We agree goals, pages, features and content with you." },
      { title: "Design", desc: "Layouts and designs for desktop and mobile, revised with your feedback." },
      { title: "Build", desc: "Development, content, forms and tracking, tested on real devices." },
      { title: "Launch & support", desc: "Go live with SEO basics checked, then ongoing updates and help." },
    ],
    faqs: [
      {
        q: "How long does it take to build a website?",
        a: "A standard business website usually takes two to four weeks. Web apps and larger sites take longer; we give you a timeline after the first call.",
      },
      {
        q: "How much does a website cost?",
        a: "It depends on the pages and features you need. Our pricing page lists our website plans, and we quote custom projects after a short call.",
      },
      {
        q: "Will my website work on mobile phones?",
        a: "Yes. Every site we build is designed mobile-first and tested on phones and tablets before launch.",
      },
    ],
  },
  {
    slug: "digital-marketing-agency-dhanbad",
    imageAlt: "Local shops, a clinic and a coaching centre in Dhanbad getting found on the map",
    name: "Digital Marketing in Dhanbad",
    metaTitle: "Digital Marketing Agency in Dhanbad, Jharkhand",
    metaDescription:
      "BuzingBee is a digital marketing agency in Dhanbad, at Bank More: SEO, Google and Meta ads, social media, websites and AI automation for local businesses.",
    keywords: [
      "digital marketing agency in dhanbad",
      "digital marketing company dhanbad",
      "seo services dhanbad",
      "social media marketing dhanbad",
      "website development dhanbad",
      "digital marketing jharkhand",
    ],
    eyebrow: "Dhanbad, Jharkhand",
    heading: "Digital marketing agency in Dhanbad",
    intro:
      "BuzingBee's office is at Bank More, Dhanbad. We help clinics, real estate firms, coaching institutes, shops and service businesses in Dhanbad and across Jharkhand get found online and turn that into enquiries.",
    offerings: [
      {
        title: "Local SEO in Dhanbad",
        desc: "Google Business Profile, local pages and reviews so you appear when people nearby search.",
      },
      {
        title: "Google & Meta ads",
        desc: "Campaigns targeted to Dhanbad and nearby areas, aimed at calls, WhatsApp messages and leads.",
      },
      {
        title: "Social media marketing",
        desc: "Content, Reels and page management for Instagram and Facebook.",
      },
      {
        title: "Website development",
        desc: "Fast, mobile-friendly websites and landing pages for local businesses.",
      },
      {
        title: "WhatsApp & AI automation",
        desc: "Chatbots and follow-ups that answer enquiries even after shop hours.",
      },
      {
        title: "Personal branding",
        desc: "Online presence for doctors, founders and professionals in Dhanbad.",
      },
    ],
    process: [
      { title: "Meet", desc: "Visit us at Bank More or talk on a call about your business and goals." },
      { title: "Audit", desc: "We check your Google listing, website, social media and competitors." },
      { title: "Plan", desc: "A plan and budget suited to the Dhanbad market and your customers." },
      { title: "Run & report", desc: "We run the work and report each month on enquiries and results." },
    ],
    faqs: [
      {
        q: "Where is BuzingBee's office in Dhanbad?",
        a: "Our office is at 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007. You can visit us or book a call through the contact page.",
      },
      {
        q: "Do you work only with businesses in Dhanbad?",
        a: "No. We are based in Dhanbad and work with businesses across Jharkhand and the rest of India.",
      },
      {
        q: "Can you help my business show up on Google Maps in Dhanbad?",
        a: "Yes. We set up and optimise your Google Business Profile, local listings and reviews so you appear in local map results.",
      },
    ],
    areaServed: { type: "City", name: "Dhanbad" },
  },
];

export const getServicePage = (slug: string) => SERVICE_PAGES.find((p) => p.slug === slug);

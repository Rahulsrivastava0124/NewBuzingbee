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
  /** lowest plan that covers it (prices in lib/data.ts), shown on /services */
  from: string;
  /** <title> (the site template adds " | BuzingBee") */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  heading: string;
  intro: string;
  /** heading (default "What we do") and intro of the offerings section */
  offeringsTitle?: string;
  offeringsLead?: string;
  offerings: { title: string; desc: string; href?: string }[];
  /** who it is for: shown between the offerings and the process */
  audience?: { title: string; lead: string; items: { title: string; desc: string }[] };
  /** live website screenshots and website plans (home page sections) */
  showWebsites?: boolean;
  process: { title: string; desc: string }[];
  /** heading (default "How we work"), intro, small print and step label (default "Step") of the process section */
  processIntro?: { title: string; lead: string; note: string; label: string };
  faqs: { q: string; a: string }[];
  /** where the service is offered, for the Service schema; defaults to India.
      A City page also gets call and WhatsApp buttons, Google reviews and the office map. */
  areaServed?: { type: "City" | "Country"; name: string };
};

// The 4-day promise, on both website pages. Its limits (up to 8 pages, counted from when the content is in)
// are part of it: keep them wherever it is repeated.
const WEBSITE_IN_4_DAYS: Pick<ServicePage, "process" | "processIntro"> = {
  processIntro: {
    title: "Your Website, Live in 4 Days",
    lead: "AI handles the slow, repetitive work, so we move fast. Our developers plan, design and check everything.",
    note: "For business websites of up to 8 pages. The 4 days start once we have your text, photos and logo. Online stores, web apps and larger sites take longer; we share a timeline after the first call.",
    label: "Day",
  },
  process: [
    { title: "Plan", desc: "On a call or at our Dhanbad office, we agree the pages you need. AI speeds up our research on your competitors." },
    { title: "Design", desc: "You see the homepage design first and tell us what to change." },
    { title: "Build", desc: "AI helps us code faster. Our developers review the work and add your content." },
    { title: "Test & launch", desc: "We check it on phones and desktop, then take it live on your domain." },
  ],
};

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: "shopify-development",
    imageAlt: "Boutique owner packing an order beside her online store on a laptop and phone",
    name: "Shopify Stores",
    from: "₹14,999 a month",
    metaTitle: "Shopify Store Development Agency",
    metaDescription:
      "Shopify development agency in India for new stores, theme design, custom sections, apps, migration and speed. We build Shopify stores that are easy to buy from.",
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
      "We are a Shopify development agency in India. We design and build stores that load fast, look like your brand and make it easy to buy, so more of your visitors place an order.",
    offerings: [
      {
        title: "New Shopify store setup",
        desc: "Store setup, theme design, product and collection structure, payments, shipping and taxes, ready to launch.",
      },
      {
        title: "Theme customisation",
        desc: "Custom sections, landing pages and product pages, so your store does not look like everyone else's.",
      },
      {
        title: "Migration to Shopify",
        desc: "Move from WooCommerce, Wix or a custom site with products, customers and SEO redirects carried over.",
      },
      {
        title: "Apps & integrations",
        desc: "We connect reviews, subscriptions, WhatsApp, shipping, accounting and marketing tools and set them up for you.",
      },
      {
        title: "Speed & Core Web Vitals",
        desc: "Lighter themes, smaller images and fewer scripts, so pages open faster for buyers and for Google.",
      },
      {
        title: "Conversion rate optimisation",
        desc: "We improve and test your product pages, cart and checkout to get more orders and bigger ones.",
      },
    ],
    process: [
      { title: "Discover", desc: "We study your products, customers and competitors and agree the goals for the store." },
      { title: "Design", desc: "Wireframes and designs for the home, collection, product and cart pages." },
      { title: "Build", desc: "We build the theme, add apps, content and tracking, and test it all on phones and desktop." },
      { title: "Launch & grow", desc: "Your store goes live, and we keep improving it from what real buyers do." },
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
    from: "₹19,999 a month",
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
      "We are a performance marketing agency for Google Ads and Meta Ads. We plan campaigns around your margins and what people are ready to buy, and track them so you know what your money brought back.",
    offeringsLead:
      "From the first ad to the monthly report, one team runs it all. You always know what you spent and how many enquiries came in.",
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
        desc: "Scripts, images and customer-style videos, tested to find the message that sells.",
      },
      {
        title: "Landing pages",
        desc: "Fast, focused pages built to turn ad clicks into enquiries and orders.",
      },
      {
        title: "Tracking & attribution",
        desc: "Pixels, conversion APIs and server-side tracking, so your reports match the leads and orders you really got.",
      },
      {
        title: "Reporting",
        desc: "Simple reports on cost per lead, ROAS and revenue, with the next steps we recommend.",
      },
    ],
    process: [
      { title: "Audit", desc: "We review your current ads, tracking, offers and landing pages." },
      { title: "Plan", desc: "We decide where to advertise, how much to spend, who to reach and what to show them." },
      { title: "Launch", desc: "Your ads go live once we have checked that every call, form and order is tracked." },
      { title: "Optimise & scale", desc: "We test ads, audiences and bids every week and move the budget to what works." },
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
    from: "₹24,999",
    metaTitle: "AI Automation Services: AI Agents & Chatbots",
    metaDescription:
      "BuzingBee builds AI agents, chatbots, WhatsApp automation and workflow automation that handle support, sales and operations 24/7.",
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
      "Our AI automation services take care of repeat work. AI agents and chatbots answer customers and sort your leads, and your tools share data on their own, so your team can focus on work that needs people.",
    offeringsTitle: "AI Automation for Everyday Business Work",
    offeringsLead:
      "Think of the questions you answer ten times a day, or the leads someone types into a sheet by hand. We set up AI automation for businesses across India to do that for you.",
    offerings: [
      {
        title: "AI agents",
        desc: "Trained on your business, they answer support questions, book appointments and follow up on leads.",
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
        desc: "Each lead goes to the right person and gets a follow-up, and your sales team gets an alert.",
      },
      {
        title: "Custom AI tools",
        desc: "Internal tools for documents, reports and content, built around how your team works.",
      },
    ],
    process: [
      { title: "Map", desc: "We find the repetitive tasks that cost your team the most time." },
      { title: "Design", desc: "We agree with you what the bot says, which tools it connects to and when a person takes over." },
      { title: "Build", desc: "We build it, connect it to your tools and test it with real customer questions." },
      { title: "Run & improve", desc: "We read the chats, fix weak answers and improve the setup." },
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
    from: "₹24,999",
    metaTitle: "WhatsApp Automation & API Services in India",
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
      { title: "Set up", desc: "We prepare your Business API number, message templates and opt-ins and send them for approval." },
      { title: "Build & test", desc: "We build the chat flows, connect your tools and test with real customer questions." },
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
    from: "₹14,999 a month",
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
      "Our SEO services start with what is stopping Google from ranking your site. We fix that, then build pages for the searches your customers make. Every month you see the traffic and enquiries it brought.",
    offerings: [
      {
        title: "SEO audit",
        desc: "A full check of your site's indexing, speed, structure, content and links, with a list of what to fix first.",
      },
      {
        title: "Technical SEO",
        desc: "We fix crawling, sitemaps, redirects, Core Web Vitals, structured data and mobile problems.",
      },
      {
        title: "Keyword research",
        desc: "We find what your buyers type into Google and give each page a search worth ranking for.",
      },
      {
        title: "On-page optimisation",
        desc: "We go page by page and improve titles, descriptions, headings, links and text.",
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
      { title: "Plan", desc: "We list the keywords, pages and fixes, and start with the ones that can help most." },
      { title: "Fix & publish", desc: "We make the fixes, improve your pages and publish new content." },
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
    from: "₹27,999 a month",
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
      "More buyers now ask ChatGPT, Gemini, Perplexity or Google's AI Overviews before they choose. Our AI SEO and GEO services make your business easy for these tools to find, understand and mention.",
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
        desc: "Code on your pages (schema) that tells search engines and AI tools who you are, what you do and where.",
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
      { title: "Fix the basics", desc: "We let AI crawlers in, add structured data and make your business details match everywhere." },
      { title: "Build answers", desc: "We write pages that answer the questions your buyers ask AI." },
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
    from: "₹14,999 a month",
    metaTitle: "Social Media Marketing Agency in India",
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
      "As your social media marketing agency, we plan, make and post content for Instagram, Facebook, LinkedIn and YouTube. We build it around what your customers care about, and make it easy for them to message you.",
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
        desc: "We script, shoot and edit Reels and Shorts that catch people in the first few seconds.",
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
      { title: "Plan", desc: "We pick the topics and formats and make a monthly calendar for you to approve." },
      { title: "Create & post", desc: "We design, shoot and write the posts, and publish them on time once you approve." },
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
    from: "₹9,999 a month",
    metaTitle: "Website Development Company: SEO-Ready Sites",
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
      "We design and build business websites, landing pages and web apps. They open quickly on any phone, are ready for Google from day one and make it easy to contact you. A business website of up to 8 pages is live in 4 days once we have your content.",
    offeringsTitle: "Websites That Load Fast and Bring in Enquiries",
    offeringsLead:
      "Most customers look at your website before they call. As a website development company in India, we build sites that answer their questions and make that call easy.",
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
        title: "Web & mobile apps",
        desc: "Custom dashboards, portals and booking systems, and Android and iOS apps, connected to the tools you already use.",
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
    ...WEBSITE_IN_4_DAYS,
    faqs: [
      {
        q: "How long does it take to build a website?",
        a: "A business website of up to 8 pages takes 4 days, counted from when we have your text, photos and logo. Online stores, web apps and larger sites take longer; we give you a timeline after the first call.",
      },
      {
        q: "How much does a website cost?",
        a: "It depends on the pages and features you need. Our pricing page lists our website plans, and we quote custom projects after a short call.",
      },
      {
        q: "Will my website work on mobile phones?",
        a: "Yes. We design for phones first and test every site on phones and tablets before launch.",
      },
    ],
  },
  {
    slug: "digital-marketing-agency-dhanbad",
    imageAlt: "Local shops, a clinic and a coaching centre in Dhanbad getting found on the map",
    name: "Digital Marketing in Dhanbad",
    from: "₹12,999 a month",
    metaTitle: "Digital Marketing Agency in Dhanbad, Jharkhand",
    metaDescription:
      "BuzingBee is a digital marketing agency in Dhanbad, at Bank More: SEO, Google and Meta ads, social media, websites and AI automation for local businesses.",
    keywords: [
      "digital marketing agency in dhanbad",
      "digital marketing company dhanbad",
      "seo services dhanbad",
      "social media marketing dhanbad",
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
        href: "/services/website-development-company-dhanbad",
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
    audience: {
      title: "Marketing for Dhanbad businesses",
      lead: "A patient looking for a doctor and a parent choosing a coaching institute search in different ways. We plan the work around how your customers decide.",
      items: [
        { title: "Clinics & doctors", desc: "Show up when people search for a doctor nearby, with timings, directions and a call button that work." },
        { title: "Coaching & schools", desc: "Admission campaigns timed to the session, with every enquiry followed up on WhatsApp." },
        { title: "Real estate", desc: "Site-visit enquiries for flats, plots and projects through Google, Facebook and Instagram ads." },
        { title: "Shops & showrooms", desc: "Bring nearby buyers to the store with Google Maps, reviews and local offers." },
        { title: "Restaurants & banquets", desc: "Reels, photos and local ads that bring table bookings and event enquiries." },
        { title: "Service businesses", desc: "Calls and quote requests from people who need the job done now." },
      ],
    },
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
        a: "We set up and improve your Google Business Profile, local listings and reviews, which are what Google looks at for map results. No agency can guarantee a fixed position.",
      },
      {
        q: "How much does digital marketing cost in Dhanbad?",
        a: "Website plans start at ₹9,999 a month. Google Maps and local SEO plans start at ₹12,999 a month, SEO and social media at ₹14,999, and Google and Meta ads at ₹19,999. Ad budget is separate and paid directly to Google or Meta.",
      },
      {
        q: "Can you show my ads only to people in Dhanbad?",
        a: "Yes. Google and Meta both let us choose the area, so your ads can run only in Dhanbad, or also in nearby places you serve.",
      },
      {
        q: "Can we talk in Hindi?",
        a: "Yes. You can talk to our team in Hindi or English, on a call, on WhatsApp or at our Bank More office.",
      },
    ],
    areaServed: { type: "City", name: "Dhanbad" },
  },
  {
    slug: "website-development-company-dhanbad",
    image: "/assets/services/website-development-hero.webp",
    imageAlt: "A business website shown on a laptop and a phone",
    name: "Website Development in Dhanbad",
    from: "₹9,999 a month",
    metaTitle: "Website Development Company in Dhanbad",
    metaDescription:
      "Website development company in Dhanbad, at Bank More. Business websites, online stores and landing pages with hosting and support. Plans from ₹9,999 a month.",
    keywords: [
      "website development company in dhanbad",
      "website development in dhanbad",
      "web development company dhanbad",
      "website design dhanbad",
      "website designer in dhanbad",
      "ecommerce website dhanbad",
    ],
    eyebrow: "Bank More, Dhanbad",
    heading: "Website development company in Dhanbad",
    intro:
      "We design and build websites for shops, clinics, institutes and companies in Dhanbad. Sit with us at our Bank More office, tell us what your customers ask for, and we build a site that answers them and gets you calls. Up to 8 pages, live in 4 days once we have your content.",
    offeringsTitle: "What you get with your website",
    offeringsLead:
      "You do not need to arrange a domain, a server and a designer separately. One team handles it, and you know who to call when something needs changing.",
    offerings: [
      { title: "Design for your business", desc: "Pages planned around your services, photos and customers." },
      { title: "Works well on phones", desc: "Easy to read and quick to open on a phone, with call and WhatsApp buttons in reach." },
      { title: "Domain & hosting", desc: "Included for the first year in our website plans, and we set it all up for you." },
      { title: "Ready for Google", desc: "Page titles, sitemap and Google Search Console set up at launch." },
      { title: "Online store", desc: "Sell on Shopify or a custom store, with payments and delivery set up.", href: "/services/shopify-development" },
      { title: "Help after launch", desc: "Send us a change on WhatsApp or drop in at the office." },
    ],
    audience: {
      title: "What a good local website needs",
      lead: "Most visitors want one or two things and leave if they cannot find them. These are the pages we put first for each type of business.",
      items: [
        { title: "Clinic or hospital", desc: "Doctors, timings, treatments and an appointment button on the first screen." },
        { title: "Coaching or school", desc: "Courses, faculty, results and an admission enquiry form." },
        { title: "Builder or property dealer", desc: "Project photos, floor plans, location map and a site-visit form." },
        { title: "Shop or showroom", desc: "Products, prices, directions and WhatsApp ordering." },
        { title: "Hotel, restaurant or banquet", desc: "Menu, rooms or halls, photos and a booking enquiry." },
        { title: "Contractor or supplier", desc: "Services, completed work, certificates and a quote request form." },
      ],
    },
    showWebsites: true,
    ...WEBSITE_IN_4_DAYS,
    faqs: [
      {
        q: "How much does a website cost in Dhanbad?",
        a: "Our website plans start at ₹9,999 a month, with the first year of domain, hosting and maintenance included. Online stores with up to 100 products are ₹14,999 a month. Anything beyond the plans is quoted after a short call.",
      },
      {
        q: "How many days does it take to make a website?",
        a: "A business website of up to 8 pages takes 4 days, counted from when we have your text, photos and logo. Online stores and custom work take longer.",
      },
      {
        q: "What do I need to give you to start?",
        a: "Your business name, logo, list of services, contact details and some photos. If you do not have the text ready, we help you write it.",
      },
      {
        q: "Can you redesign my old website?",
        a: "Yes. We keep what works, fix what does not, and redirect the old page addresses so your Google results are not lost.",
      },
      {
        q: "Will my website come on Google?",
        a: "We set it up so Google can find and read it. Ranking above other businesses for a search takes ongoing SEO, and nobody can guarantee a fixed position.",
      },
      {
        q: "Can I visit your office?",
        a: "Yes. We are at 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007. Call before you come so the right person is free to meet you.",
      },
    ],
    areaServed: { type: "City", name: "Dhanbad" },
  },
];

export const getServicePage = (slug: string) => SERVICE_PAGES.find((p) => p.slug === slug);

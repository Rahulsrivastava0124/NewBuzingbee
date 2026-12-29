// ─── UNIFIED SERVICE CATEGORIES FOR TABS & HOMEPAGE ───
export const serviceCategories = [
  {
    id: "digital-marketing",
    // alt text for public/assets/services/category-<id>.webp
    imageAlt: "Marketing team member managing SEO, content, social media and email from one desk",
    label: "Digital Marketing",
    description:
      "Get found on Google, stay in touch with customers and bring in more enquiries.",
    services: [
      {
        title: "Search Engine Optimization (SEO)",
        items: [
          "On-page, off-page and technical SEO that helps you rank higher on Google.",
        ],
      },
      {
        title: "Content Marketing",
        items: [
          "Blogs, videos and infographics that answer what your customers ask.",
        ],
      },
      {
        title: "Social Media Marketing (SMM)",
        items: [
          "We plan, post and reply for you on Facebook, Instagram, LinkedIn and YouTube.",
        ],
      },
      {
        title: "Email & SMS Marketing",
        items: [
          "Automatic emails and messages that follow up on leads and bring customers back.",
        ],
      },
      {
        title: "Influencer & Affiliate Marketing",
        items: ["Creators who suit your brand promote it, paid on performance."],
      },
      {
        title: "Conversion Rate Optimization (CRO)",
        items: [
          "A/B tests on your pages, so more visitors call, enquire or buy.",
        ],
      },
    ],
  },
  {
    id: "web-app-development",
    imageAlt: "Developer building a website and a mobile app on two screens",
    label: "Web & App Development",
    description:
      "Websites, online stores and apps, built around how your business works.",
    services: [
      {
        title: "Website Development",
        items: [
          "Business websites, from the design you see to the system behind it.",
        ],
      },
      {
        title: "Mobile App Development",
        items: [
          "Android and iOS apps, native or built once for both with Flutter or React Native.",
        ],
      },
      {
        title: "Shopify Development",
        items: [
          "Shopify stores with theme design, products, payments and shipping set up.",
        ],
      },
      {
        title: "E-commerce Development",
        items: [
          "Online stores on Shopify, WooCommerce or Magento.",
        ],
      },
      {
        title: "Web Application Development",
        items: [
          "SaaS products, customer portals and tools for your own team.",
        ],
      },
      {
        title: "API Development & Integration",
        items: [
          "Connecting your software so data moves between systems automatically.",
        ],
      },
    ],
  },
  {
    id: "advertising",
    imageAlt: "Marketer setting an ad budget for search, social, video and shopping ads",
    label: "Advertising (Ads)",
    description:
      "Paid ads that put you in front of buyers as soon as they go live.",
    services: [
      {
        title: "Search Engine Marketing (SEM/PPC)",
        items: [
          "Google Ads and Bing Ads that reach people while they search for what you sell.",
        ],
      },
      {
        title: "Social Media Advertising",
        items: [
          "Sponsored posts, carousel ads and story ads on Meta, LinkedIn and YouTube.",
        ],
      },
      {
        title: "Display & Video Advertising",
        items: [
          "Banner ads on websites in the Google Display Network, and video ads on YouTube.",
        ],
      },
      {
        title: "Shopping Ads",
        items: [
          "Product Listing Ads (PLAs) that show your photo and price in Google results.",
        ],
      },
      {
        title: "Retargeting Ads",
        items: [
          "Ads for people who visited your website but did not enquire or buy.",
        ],
      },
    ],
  },
  {
    id: "ai-services",
    imageAlt: "AI assistant helping a marketing team with chat, content and predictions",
    label: "AI (Artificial Intelligence)",
    description:
      "AI tools that save time on marketing and customer replies, checked by our team.",
    services: [
      {
        title: "AI-Assisted SEO",
        items: [
          "AI tools help us see what people search for and spot new keywords early.",
        ],
      },
      {
        title: "AI Content Generation",
        items: [
          "Quick drafts of SEO copy, ad headlines and visuals, edited by our team.",
        ],
      },
      {
        title: "Predictive Analytics",
        items: [
          "An estimate of how a campaign may do before you spend the budget.",
        ],
      },
      {
        title: "AI Chatbots & Conversational Marketing",
        items: ["Chatbots that answer questions and collect leads 24/7."],
      },
      {
        title: "Automated Bidding",
        items: [
          "AI adjusts your ad bids in real time to get more from your budget.",
        ],
      },
    ],
  },
  {
    id: "geo-services",
    imageAlt: "Local shop shown in an AI answer and on a map",
    label: "GEO (Generative Engine & Local)",
    description:
      "Get found in AI answers and in searches near you.",
    services: [
      {
        title: "Generative Engine Optimization (GEO)",
        items: [
          "Help Google AI Overviews, ChatGPT and other AI tools find and mention your brand.",
        ],
      },
      {
        title: "Local SEO & GEO-Targeting",
        items: [
          "Google Business Profile and Maps work that brings nearby people to your door.",
        ],
      },
      {
        title: "Location-Based Advertising",
        items: [
          "Local search ads shown to people who are near your shop or office.",
        ],
      },
      {
        title: "AEO (Answer Engine Optimization)",
        items: [
          "Clear answers on your pages that voice assistants and AI chatbots can quote.",
        ],
      },
    ],
  },
];

/* ─── SERVICE PLANS (TAB VIEW) ─── */
export const servicePlansByCategory = [
  {
    id: "digital-marketing",
    label: "Digital Marketing",
    plans: [
      {
        name: "Starter",
        price: "₹14,999",
        period: "/month",
        description: "For local businesses starting with digital marketing.",
        features: [
          "SEO audit, setup and keyword map",
          "10 keywords tracked on Google",
          "8 social media posts a month with captions",
          "On-page SEO for your main pages",
          "Monthly content calendar",
          "Google Business Profile support",
          "Competitor check every month",
          "Monthly performance report",
        ],
      },
      {
        name: "Growth",
        price: "₹29,999",
        period: "/month",
        description: "For businesses that want a steady flow of leads.",
        features: [
          "Everything in Starter",
          "25 keywords tracked on Google",
          "12 social media posts and 4 reels a month",
          "2 SEO blog articles a month",
          "Technical SEO fixes and backlinks",
          "Google and Meta ads optimization",
          "Comment and message replies",
          "Strategy call every 2 weeks",
        ],
      },
      {
        name: "Scale",
        price: "Custom",
        period: "",
        description: "SEO, ads and PR run together, for brands growing fast.",
        features: [
          "Everything in Growth",
          "Full-funnel campaign management",
          "SEO for highly competitive keywords",
          "Digital PR and more backlinks",
          "CRO + automation workflow",
          "Custom reporting dashboard",
          "Weekly progress review",
          "Dedicated growth manager",
        ],
      },
    ],
  },
  {
    id: "web-app-development",
    label: "Web & App Development",
    plans: [
      {
        name: "MVP",
        price: "₹49,999",
        period: "starting",
        description: "Get the first version of your app live, with only what it needs.",
        features: [
          "Web app or Android app, up to 10 screens",
          "Custom UI/UX design, 2 revision rounds",
          "Login with mobile OTP or Google",
          "Push or email notifications",
          "Admin panel to manage users and content",
          "1 integration (payment, SMS or maps)",
          "Testing and Play Store or web launch",
          "1 month free support + source code",
        ],
      },
      {
        name: "Business",
        price: "₹1,19,999",
        period: "starting",
        description: "A full website or app for your day-to-day business work.",
        features: [
          "Everything in MVP, on web or Android + iOS",
          "Up to 20 screens with custom modules",
          "Payments by UPI, card and net banking",
          "Up to 3 user roles with permissions",
          "Admin dashboard with reports",
          "Up to 3 more integrations",
          "3 design revision rounds + team training",
          "3 months free support + source code",
        ],
      },
      {
        name: "Enterprise",
        price: "Custom",
        period: "",
        description: "For high traffic, large catalogues and many users.",
        features: [
          "Everything in Business",
          "Web, Android and iOS apps together",
          "As many screens and roles as you need",
          "Built and tested for heavy traffic",
          "Connected to your existing software",
          "Dedicated project manager",
          "Daily backups and monitoring",
          "Yearly support with fixed response times",
        ],
      },
    ],
  },
  {
    id: "advertising",
    label: "Advertising (Ads)",
    note: "Ad spend, GST, CRM subscriptions and third-party charges are extra. Video ads are made from available footage. We recommend starting with 3 months. Advanced integrations depend on technical feasibility. Leads, sales and ROAS are not guaranteed.",
    plans: [
      {
        name: "Bee Launch",
        price: "₹17,999",
        period: "/month",
        description: "For startups and small businesses starting with ads.",
        features: [
          "Meta or Google ads, up to 3 campaigns",
          "Ad account setup and audit",
          "Keyword, audience and competitor research",
          "4 image ads a month with copy",
          "Basic conversion tracking",
          "Basic retargeting and A/B testing",
          "Weekly optimization",
          "Monthly report and strategy call",
        ],
      },
      {
        name: "Bee Growth",
        price: "₹39,999",
        period: "/month",
        description: "For growing businesses that want steady leads.",
        features: [
          "Everything in Bee Launch",
          "Meta and Google ads, up to 8 campaigns",
          "8 image ads and 2 video ads a month",
          "1 landing page made at the start",
          "GA4, GTM and Meta Conversion API setup",
          "Leads sent to your CRM and WhatsApp",
          "Live dashboard, report every 15 days",
          "Dedicated account manager",
        ],
      },
      {
        name: "Bee Scale",
        price: "Custom",
        period: "from ₹79,999/month",
        description: "For fast-growing brands and large companies.",
        features: [
          "Everything in Bee Growth",
          "Ads on multiple platforms",
          "20 image ads and 6 video ads a month",
          "2 landing pages a month",
          "Marketing automation",
          "Daily monitoring, weekly report and call",
          "Dedicated marketing team",
          "Priority support",
        ],
      },
    ],
  },
  {
    id: "ai-services",
    label: "AI Services",
    note: "GST, AI/API usage, WhatsApp messaging, hosting and software subscriptions are extra. Scope and integrations depend on technical feasibility. Included support covers the agreed work; new features and ongoing maintenance are quoted separately.",
    plans: [
      {
        name: "Bee Assist",
        price: "₹24,999",
        period: "starting",
        description: "Start with one chatbot and see how much time it saves.",
        features: [
          "1 chatbot on WhatsApp or your website",
          "Trained on your services and FAQs",
          "Works in Hindi and English",
          "Lead details saved to a sheet or CRM",
          "Handover to your team in chat",
          "AI audit + roadmap",
          "Testing and team training",
          "1 month free support after launch",
        ],
      },
      {
        name: "Bee Automate",
        price: "₹59,999",
        period: "starting",
        description: "AI automation across sales and support to save time and money.",
        features: [
          "Everything in Bee Assist",
          "Chatbot on WhatsApp and your website",
          "Up to 5 automation flows",
          "CRM and existing tools connected",
          "Automatic follow-ups and reminders",
          "Appointment booking in chat",
          "Dashboard with lead reports",
          "3 months free support after launch",
        ],
      },
      {
        name: "Bee Intelligence",
        price: "Custom",
        period: "",
        description: "AI built around your own data and the way you work.",
        features: [
          "Everything in Bee Automate",
          "Model strategy + deployment",
          "Connected to your own data",
          "Custom dashboards",
          "Security & governance support",
          "Training for every team",
          "Continuous optimization",
          "Priority support",
        ],
      },
    ],
  },
  {
    id: "geo-services",
    label: "GEO & Local",
    note: "GST, paid directory fees, hosting and third-party subscriptions are extra. Citations depend on the directories available. Listing approval, search rankings, AI mentions and lead numbers are not guaranteed.",
    plans: [
      {
        name: "Bee Local",
        price: "₹12,999",
        period: "/month",
        description: "Show up more in local searches and on Google Maps.",
        features: [
          "Google Business Profile optimization",
          "8 Google posts a month",
          "10 photo uploads a month",
          "20 local citations a month",
          "25 local keywords tracked",
          "Name, address and phone check",
          "Review strategy and reply templates",
          "Monthly report with calls and directions",
        ],
      },
      {
        name: "Bee Reach",
        price: "₹27,999",
        period: "/month",
        description: "For businesses that serve several towns or a whole region.",
        features: [
          "Everything in Bee Local",
          "2 location landing pages a month",
          "16 Google posts a month",
          "30 local citations a month",
          "60 local keywords tracked",
          "AEO + GEO optimization",
          "Review replies written by us",
          "Report and call every 2 weeks",
        ],
      },
      {
        name: "Bee Network",
        price: "Custom",
        period: "",
        description:
          "For brands with several branches that each need to be found.",
        features: [
          "Everything in Bee Reach",
          "Multi-location SEO architecture",
          "A Google profile managed for each branch",
          "A landing page for each branch",
          "Review replies for every branch",
          "Local competitor tracking",
          "Centralized reporting",
          "Dedicated strategist",
        ],
      },
    ],
  },
];
/* ─── STATS ─── */
export const stats = [
  { value: 261, suffix: "+", label: "Projects Delivered" },
  { value: 196, suffix: "+", label: "Happy Clients" },
  { value: 5, suffix: "+", label: "Years Experience" },
  { value: 98, suffix: "%", label: "Client Satisfaction" },
];

/* ─── SERVICES ─── */
export const services = [
  {
    id: "web-design",
    icon: "Globe",
    title: "Web Design & Development",
    description:
      "We build fast, responsive, and visually stunning websites that convert visitors into customers.",
    items: [
      "Responsive Web Design",
      "Front-End & Back-End Development",
      "Custom Web Portals",
      "UI/UX Wireframes & Prototyping",
      "CMS Development",
    ],
  },
  {
    id: "mobile-app",
    icon: "Smartphone",
    title: "Mobile App Development",
    description:
      "Native and cross-platform mobile apps that work smoothly on Android and iOS.",
    items: [
      "Android & iOS Development",
      "Cross-Platform (React Native / Flutter)",
      "UI/UX for Mobile",
      "App Store Deployment",
      "API Integration",
    ],
  },
  {
    id: "ai-ml",
    icon: "Brain",
    title: "AI & ML Development",
    description:
      "Use AI and machine learning to automate tasks and forecast demand.",
    items: [
      "Predictive Analytics",
      "Natural Language Processing",
      "AI Chatbots & Virtual Assistants",
      "Image & Voice Recognition",
      "ML Model Development",
    ],
  },
  {
    id: "custom-app",
    icon: "Code2",
    title: "Custom Application Development",
    description:
      "Tailor-made applications designed to solve your unique business challenges from day one.",
    items: [
      "MVP Development",
      "Progressive Web Apps (PWAs)",
      "UI/UX Design",
      "App Maintenance & Support",
      "App Modernization",
    ],
  },
  {
    id: "wordpress-shopify",
    icon: "ShoppingBag",
    title: "WordPress & Shopify Development",
    description:
      "Launch and scale your online presence with powerful WordPress and Shopify solutions.",
    items: [
      "Custom Theme Design",
      "WordPress Services",
      "WooCommerce Integration",
      "Shopify Store Setup",
      "Speed & Performance Optimization",
    ],
  },
  {
    id: "ecommerce",
    icon: "ShoppingCart",
    title: "E-Commerce Solutions",
    description:
      "Online stores with product pages, payments, inventory and order management set up.",
    items: [
      "Custom eCommerce Development",
      "eCommerce Mobile Apps",
      "Payment Gateway Integration",
      "Product & Inventory Management",
      "Multi-Vendor Marketplace",
    ],
  },
];

/* ─── DIGITAL MARKETING SERVICES ─── */
export const digitalMarketingServices = [
  {
    id: "seo",
    icon: "Search",
    title: "SEO Optimization",
    description:
      "Rank higher on Google with on-page, off-page and technical SEO.",
    items: [
      "Keyword Research & Strategy",
      "On-Page SEO Optimization",
      "Technical SEO Audits",
      "Link Building & Outreach",
      "Local SEO & Google My Business",
    ],
  },
  {
    id: "social-media",
    icon: "Share2",
    title: "Social Media Marketing",
    description:
      "Build brand awareness and engage your audience across all major social platforms.",
    items: [
      "Social Media Strategy",
      "Content Creation & Scheduling",
      "Community Management",
      "Influencer Marketing",
      "Social Media Analytics",
    ],
  },
  {
    id: "ppc",
    icon: "Target",
    title: "Google & Meta Ads (PPC)",
    description:
      "Paid campaigns on Google and Meta, tracked to the leads and sales they bring.",
    items: [
      "Google Ads Campaigns",
      "Meta (Facebook & Instagram) Ads",
      "Remarketing & Retargeting",
      "A/B Testing & Optimization",
      "Campaign Analytics & Reporting",
    ],
  },
  {
    id: "email-marketing",
    icon: "Mail",
    title: "Email Marketing Campaigns",
    description:
      "Nurture leads and drive conversions with targeted, automated email marketing workflows.",
    items: [
      "Email Campaign Strategy",
      "Automated Drip Campaigns",
      "Newsletter Design & Management",
      "List Segmentation",
      "Performance Tracking",
    ],
  },
  {
    id: "content-marketing",
    icon: "FileText",
    title: "Content Marketing",
    description:
      "Attract, engage, and convert with high-quality content that tells your brand story.",
    items: [
      "Blog & Article Writing",
      "Video Content Production",
      "Infographic Design",
      "Content Strategy & Planning",
      "SEO Content Optimization",
    ],
  },
  {
    id: "branding",
    icon: "Palette",
    title: "Brand Identity & Logo Design",
    description:
      "Create a memorable brand identity that resonates with your audience and stands the test of time.",
    items: [
      "Logo Design & Brand Mark",
      "Brand Guidelines & Style Guide",
      "Business Card & Stationery",
      "Brand Strategy & Positioning",
      "Visual Identity System",
    ],
  },
];

/* ─── PROCESS STEPS ─── */
export const processSteps = [
  {
    step: 1,
    title: "Discovery",
    description:
      "We learn your business goals, your customers and your competitors.",
  },
  {
    step: 2,
    title: "Design",
    description:
      "Our designers craft stunning, user-centric interfaces that align with your brand identity.",
  },
  {
    step: 3,
    title: "Develop",
    description:
      "Our developers build the designs with clean, fast code.",
  },
  {
    step: 4,
    title: "Deploy",
    description:
      "We launch your project with rigorous testing, optimization, and ongoing support.",
  },
];

/* ─── PRICING ─── */
export const pricingPlans = [
  {
    id: "basic",
    name: "Basic Plan",
    monthlyPrice: 9999,
    yearlyPrice: 49990,
    currency: "₹",
    description: "For small businesses and startups getting online.",
    featured: false,
    features: [
      "Up to 8 Pages",
      "Custom Homepage Design",
      "1 Year Free Domain and Hosting",
      "5 Business Email IDs (Free for 1 Year)",
      "1 Year Free Maintenance",
      "Homepage Content Written by Us",
      "Blog / News Section",
      "WhatsApp, Call Button and 2 Enquiry Forms",
      "2 Design Revision Rounds",
      "Free SSL Certificate",
      "Admin Access to Edit Your Site",
      "Works on Mobile, Tablet and Desktop",
      "On-Page SEO Setup",
      "Google Business Profile Linking",
      "Google Analytics and Search Console Setup",
      "Google Maps and Social Media Links",
      "Testimonials / Reviews Section",
      "Fast Loading Pages",
      "Weekly Backups",
      "Privacy Policy & Terms Pages",
      "Content Moved from Your Old Website (Up to 8 Pages)",
      "30 Minute Training to Update Your Site",
      "Support on Call and WhatsApp",
    ],
  },
  {
    id: "standard",
    name: "Standard Plan",
    monthlyPrice: 14999,
    yearlyPrice: 99990,
    currency: "₹",
    description: "For growing businesses that need more pages or an online store.",
    featured: true,
    features: [
      "Up to 20 Pages or a Store with 100 Products",
      "Fully Custom Design",
      "1 Year Free Domain and Hosting",
      "10 Business Email IDs (Free for 1 Year)",
      "1 Year Free Maintenance",
      "Homepage + 3 Key Pages Written by Us",
      "Payment Gateway (UPI, Cards, Net Banking)",
      "Booking / Appointment System",
      "Everything in the Basic Plan",
      "3 Design Revision Rounds",
      "Up to 3 Integrations (CRM, WhatsApp, SMS)",
      "Advanced SEO (On-Page + Technical)",
      "Website in 2 Languages",
      "Custom Animations",
      "Live Chat Integration",
      "Google & Meta Pixel Setup",
      "Newsletter Sign-up Form",
      "Daily Backups",
      "Content Moved from Your Old Website (Up to 20 Pages)",
      "1 Hour Training to Update Your Site",
      "Priority Support (12hr Response)",
    ],
  },
  {
    id: "premium",
    name: "Premium Plan",
    monthlyPrice: 19999,
    yearlyPrice: 199990,
    currency: "₹",
    description: "For large online stores, portals and growing companies.",
    featured: false,
    features: [
      "Up to 40 Pages or a Store with 500 Products",
      "Customer Login and Staff Roles",
      "Custom Admin Dashboard with Reports",
      "CRM + Up to 5 Integrations",
      "Courier Tracking and GST Invoices",
      "Homepage + 8 Key Pages Written by Us",
      "1 Year Free Domain, Hosting and Maintenance",
      "15 Business Email IDs (Free for 1 Year)",
      "Everything in the Standard Plan",
      "4 Design Revision Rounds",
      "Product Filters, Search and Coupons",
      "Abandoned Cart Reminders",
      "Dealer / Wholesale Pricing",
      "Order Updates by Email and WhatsApp",
      "Speed and Security Report",
      "Dedicated Project Manager",
      "90 Minute Training for Your Team",
      "Priority Support (6hr Response)",
    ],
  },
];

/* ─── PRICING FAQ ─── every answer repeats a plan above, the Refund Policy or the Terms: change them together */
const [basicPlan, standardPlan, premiumPlan] = pricingPlans;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const PRICING_FAQS = [
  {
    q: "Which website plan is right for me?",
    a: `Basic suits a small business that needs up to 8 pages. Standard is for up to 20 pages or an online store with 100 products. Premium is for up to 40 pages or a store with 500 products. They start at ${inr(basicPlan.monthlyPrice)}, ${inr(standardPlan.monthlyPrice)} and ${inr(premiumPlan.monthlyPrice)} a month. If you are not sure, tell us what you need and we will suggest one.`,
  },
  {
    q: "What is included in the price of a website plan?",
    a: "Design, the pages in your plan, the first year of domain, hosting and maintenance, business email IDs, an SSL certificate and on-page SEO setup. Open any plan above to see its full list.",
  },
  {
    q: "Is it cheaper to pay yearly?",
    a: `Yes. The Basic plan is ${inr(basicPlan.monthlyPrice)} a month, or ${inr(basicPlan.yearlyPrice)} if you pay for the year in one go. Use the Monthly and Yearly buttons at the top to compare every website plan.`,
  },
  {
    q: "Do the prices include GST?",
    a: "No. Prices are in rupees and GST is added on the invoice where it applies.",
  },
  {
    q: "Is the ad budget included in the ads plans?",
    a: "No. The plan price is our fee for running the ads. Your ad budget is separate and goes directly to Google or Meta.",
  },
  {
    q: "Can I cancel a monthly marketing plan?",
    a: "Yes. Write to us at least 15 days before your next billing date and you will not be charged for the months after it. The month already started is not refunded. Our Refund Policy has the full terms, including for yearly plans.",
  },
];

/* ─── PORTFOLIO ─── */
export const portfolioItems = [
  {
    id: 1,
    title: "FreshCart E-Commerce Platform",
    category: "E-Commerce",
    description:
      "A full-featured multi-vendor marketplace with payment integration and real-time inventory.",
    image: "/images/portfolio1.jpg",
  },
  {
    id: 2,
    title: "TechNova SaaS Dashboard",
    category: "Web Design",
    description:
      "An analytics dashboard with interactive charts and AI-generated summaries.",
    image: "/images/portfolio2.jpg",
  },
  {
    id: 3,
    title: "GreenLeaf Mobile App",
    category: "Mobile Apps",
    description:
      "Cross-platform organic grocery delivery app with route optimization and live tracking.",
    image: "/images/portfolio3.jpg",
  },
  {
    id: 4,
    title: "Luxe Interiors Brand Identity",
    category: "Branding",
    description:
      "Complete brand identity for a luxury interior design firm including logo, stationery, and guidelines.",
    image: "/images/portfolio4.jpg",
  },
  {
    id: 5,
    title: "FinEdge Banking App",
    category: "Mobile Apps",
    description:
      "A secure fintech mobile application with biometric authentication and instant transfers.",
    image: "/images/portfolio5.jpg",
  },
  {
    id: 6,
    title: "StyleHub Fashion Store",
    category: "E-Commerce",
    description:
      "High-performance Shopify store with custom theme, AR try-on feature, and influencer integration.",
    image: "/images/portfolio6.jpg",
  },
];

export const portfolioCategories = [
  "All",
  "Web Design",
  "Mobile Apps",
  "E-Commerce",
  "Branding",
];

/* ─── BLOG POSTS ─── */
export const blogPosts = [
  {
    id: 1,
    title: "The Power of Digital Marketing in 2026",
    excerpt:
      "Discover how digital marketing strategies are evolving and what your business needs to stay ahead of the competition.",
    category: "Digital Marketing",
    date: "March 10, 2026",
    image: "/assets/image/services1.png",
    slug: "power-of-digital-marketing-2026",
  },
  {
    id: 2,
    title: "How AI is Revolutionizing Customer Experience",
    excerpt:
      "From chatbots to predictive analytics, learn how AI is transforming the way businesses interact with customers.",
    category: "AI & Technology",
    date: "March 5, 2026",
    image: "/assets/image/graphics.png",
    slug: "ai-revolutionizing-customer-experience",
  },
  {
    id: 3,
    title: "SEO Strategies That Actually Work in 2026",
    excerpt:
      "Forget outdated tactics. Here are the SEO strategies that are driving real organic growth this year.",
    category: "SEO",
    date: "February 28, 2026",
    image: "/assets/image/SEO.png",
    slug: "seo-strategies-2026",
  },
  {
    id: 4,
    title: "Building a High-Converting E-Commerce Store",
    excerpt:
      "Learn the essential design principles and technical foundations behind stores that actually convert browsers into buyers.",
    category: "E-Commerce",
    date: "February 20, 2026",
    image: "/assets/image/services2.jpg",
    slug: "high-converting-ecommerce-store",
  },
  {
    id: 5,
    title: "Why Every Business Needs a Mobile App",
    excerpt:
      "Mobile apps aren't just for big brands. Here's why a mobile app can be a game-changer for businesses of any size.",
    category: "Mobile Development",
    date: "February 15, 2026",
    image: "/assets/image/app.png",
    slug: "why-business-needs-mobile-app",
  },
  {
    id: 6,
    title: "Social Media Marketing: Trends to Watch",
    excerpt:
      "Stay on top of the latest social media trends that are shaping how brands connect with their audience online.",
    category: "Social Media",
    date: "February 8, 2026",
    image: "/assets/image/social1.png",
    slug: "social-media-marketing-trends",
  },
];

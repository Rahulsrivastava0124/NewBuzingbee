// ─── UNIFIED SERVICE CATEGORIES FOR TABS & HOMEPAGE ───
export const serviceCategories = [
  {
    id: "digital-marketing",
    // alt text for public/assets/services/category-<id>.webp
    imageAlt: "Marketing team member managing SEO, content, social media and email from one desk",
    label: "Digital Marketing",
    description:
      "These services focus on building brand authority and driving organic growth.",
    services: [
      {
        title: "Search Engine Optimization (SEO)",
        items: [
          "On-page, Off-page, and Technical SEO to improve search engine rankings.",
        ],
      },
      {
        title: "Content Marketing",
        items: [
          "Developing blogs, videos, and infographics to educate and attract customers.",
        ],
      },
      {
        title: "Social Media Marketing (SMM)",
        items: [
          "Managing platforms like Facebook, Instagram, LinkedIn, and TikTok to build communities.",
        ],
      },
      {
        title: "Email & SMS Marketing",
        items: [
          "Targeted automation for nurturing leads and customer retention.",
        ],
      },
      {
        title: "Influencer & Affiliate Marketing",
        items: ["Partnering with creators for performance-based promotion."],
      },
      {
        title: "Conversion Rate Optimization (CRO)",
        items: [
          "Using A/B testing to increase the percentage of users taking desired actions.",
        ],
      },
    ],
  },
  {
    id: "web-app-development",
    imageAlt: "Developer building a website and a mobile app on two screens",
    label: "Web & App Development",
    description:
      "These technical services provide the functional foundation for your digital presence.",
    services: [
      {
        title: "Website Development",
        items: [
          "Front-end, Back-end, and Full-stack development using various frameworks.",
        ],
      },
      {
        title: "Mobile App Development",
        items: [
          "Building native or cross-platform apps for iOS and Android using tools like Flutter or React Native.",
        ],
      },
      {
        title: "E-commerce Development",
        items: [
          "Specialized stores built on Shopify, Magento, or WooCommerce.",
        ],
      },
      {
        title: "Web Application Development",
        items: [
          "Creating complex SaaS platforms and internal business portals.",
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
      "Paid strategies designed for immediate visibility and rapid traffic.",
    services: [
      {
        title: "Search Engine Marketing (SEM/PPC)",
        items: [
          "Managing Google Ads and Bing Ads to appear at the top of search results.",
        ],
      },
      {
        title: "Social Media Advertising",
        items: [
          "Running Sponsored Posts, Carousel Ads, and Story Ads on Meta, LinkedIn, and TikTok.",
        ],
      },
      {
        title: "Display & Video Advertising",
        items: [
          "Placing banner ads across the Google Display Network and video ads on YouTube.",
        ],
      },
      {
        title: "Shopping Ads",
        items: [
          "Product Listing Ads (PLAs), specifically for e-commerce products.",
        ],
      },
      {
        title: "Retargeting Ads",
        items: [
          "Reconnecting with previous website visitors to encourage conversion.",
        ],
      },
    ],
  },
  {
    id: "ai-services",
    imageAlt: "AI assistant helping a marketing team with chat, content and predictions",
    label: "AI (Artificial Intelligence)",
    description:
      "Next-generation services that use machine learning to automate and optimize marketing.",
    services: [
      {
        title: "AI-Assisted SEO",
        items: [
          "Using tools to analyze search intent and predict trending keywords.",
        ],
      },
      {
        title: "AI Content Generation",
        items: [
          "Automating the creation of SEO-friendly copy, ad headlines, and visual assets.",
        ],
      },
      {
        title: "Predictive Analytics",
        items: [
          "Forecasting campaign performance and audience behavior before spending budget.",
        ],
      },
      {
        title: "AI Chatbots & Conversational Marketing",
        items: ["Providing 24/7 automated support and lead qualification."],
      },
      {
        title: "Automated Bidding",
        items: [
          "Using AI algorithms to adjust ad bids in real-time for maximum ROI.",
        ],
      },
    ],
  },
  {
    id: "geo-services",
    imageAlt: "Local shop shown in an AI answer and on a map",
    label: "GEO (Generative Engine & Local)",
    description:
      "Strategies focused on being found in 'AI answers' and location-specific searches.",
    services: [
      {
        title: "Generative Engine Optimization (GEO)",
        items: [
          "Optimizing brand visibility specifically for AI search results like Google's AI Overviews and LLM recommendations.",
        ],
      },
      {
        title: "Local SEO & GEO-Targeting",
        items: [
          "Optimizing Google Business Profiles and maps to attract local foot traffic.",
        ],
      },
      {
        title: "Location-Based Advertising",
        items: [
          "Running Local Search Ads that trigger when users are physically near a business.",
        ],
      },
      {
        title: "AEO (Answer Engine Optimization)",
        items: [
          "Structuring content to be the primary spoken or text answer for voice assistants and AI chatbots.",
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
        description: "Best for local businesses starting digital growth.",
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
        description: "For businesses ready to scale leads consistently.",
        features: [
          "Everything in Starter",
          "25 keywords tracked on Google",
          "12 social media posts and 4 reels a month",
          "2 SEO blog articles a month",
          "Technical SEO fixes and backlinks",
          "Google and Meta ads optimization",
          "Comment and message replies",
          "Bi-weekly strategy calls",
        ],
      },
      {
        name: "Scale",
        price: "Custom",
        period: "",
        description: "Omnichannel growth engine for aggressive scaling.",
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
        description: "Launch fast with a clean, focused product build.",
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
        description: "Advanced website/app for serious business workflows.",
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
        description: "Built to handle high traffic and large catalogues.",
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
    plans: [
      {
        name: "Test Budget",
        price: "₹19,999",
        period: "/month",
        description: "Validate your channel with controlled ad experiments.",
        features: [
          "Google Search and Meta ads setup",
          "Call and form lead tracking",
          "Research for up to 150 keywords",
          "4 ad creatives a month with copy",
          "Retargeting of website visitors",
          "A/B testing of ads",
          "Weekly optimization",
          "Monthly report with cost per lead",
        ],
      },
      {
        name: "Performance",
        price: "₹39,999",
        period: "/month",
        description: "Reliable lead flow with tighter CPA control.",
        features: [
          "Everything in Test Budget",
          "Search, Display, YouTube and Shopping ads",
          "1 landing page designed by us",
          "8 ad creatives a month with copy",
          "Audience testing and lookalikes",
          "Competitor ad analysis every month",
          "Leads sent to your WhatsApp or CRM",
          "Report and call every 2 weeks",
        ],
      },
      {
        name: "Aggressive Scale",
        price: "Custom",
        period: "",
        description: "For brands optimizing at volume across channels.",
        features: [
          "Everything in Performance",
          "Cross-platform budget strategy",
          "New creatives tested every week",
          "New landing pages every month",
          "Landing page conversion testing",
          "Daily bid and budget checks",
          "Live reporting dashboard",
          "Dedicated ads manager",
        ],
      },
    ],
  },
  {
    id: "ai-services",
    label: "AI Services",
    plans: [
      {
        name: "AI Starter",
        price: "₹24,999",
        period: "starting",
        description: "Quick wins using AI automation in your workflow.",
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
        name: "AI Growth",
        price: "₹59,999",
        period: "starting",
        description: "AI automation across sales and support to save time and money.",
        features: [
          "Everything in AI Starter",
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
        name: "AI Custom",
        price: "Custom",
        period: "",
        description: "Custom AI implementation built for your business model.",
        features: [
          "Everything in AI Growth",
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
    plans: [
      {
        name: "Local Boost",
        price: "₹12,999",
        period: "/month",
        description: "Improve local visibility and map rankings quickly.",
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
        name: "Regional Growth",
        price: "₹27,999",
        period: "/month",
        description: "Scale from local to regional search dominance.",
        features: [
          "Everything in Local Boost",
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
        name: "Multi-Location",
        price: "Custom",
        period: "",
        description:
          "For multi-branch brands with location-heavy growth goals.",
        features: [
          "Everything in Regional Growth",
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
    description: "Perfect for small businesses and startups getting online.",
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
    description: "Best for growing businesses that need advanced features.",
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

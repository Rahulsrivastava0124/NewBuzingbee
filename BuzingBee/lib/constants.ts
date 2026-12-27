export const SITE_CONFIG = {
  name: "BuzingBee",
  tagline: "Digital Marketing & AI Services Agency",
  url: "https://buzingbee.com",
  email: "hello@buzingbee.com",
  phone: "+91 7360879787",
  // same number without spaces, for tel: links
  phoneTel: "+917360879787",
  // WhatsApp uses the main number too (wa.me format: country code, no "+")
  whatsapp: "917360879787",
  // Second number for calls, shown on the contact page and footer only
  altPhone: "+91 8603089777",
  altPhoneTel: "+918603089777",
  address: "01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007",
  workingHours: "Mon - Sat: 9:00 AM - 7:00 PM",
  // Trustindex review widget: the ID after "loader.js?" in the widget's "Copy code" snippet.
  // Empty = the reviews block is not rendered.
  trustindexWidgetId: "",
  // Google Business Profile: kgmid is Google's ID for the listing; the map query finds the listing by name + area
  googleBusiness: {
    name: "BuzingBee Digital Marketing Agency",
    url: "https://www.google.com/search?kgmid=/g/11wc5jm_j6",
    mapQuery: "BuzingBee Digital Marketing Agency, Bank More, Dhanbad",
    // the listing's own Maps link (cid) and pin coordinates, taken from the listing
    mapUrl: "https://maps.google.com/?cid=5810104327596916909",
    // Google Places ID of the listing, for the reviews section (lib/googleReviews.ts); not a secret
    placeId: "ChIJuT4it_1swaERrcBfShqjoVA",
    latitude: 23.7869181,
    longitude: 86.4184839,
  },
  socials: {
    instagram: "https://www.instagram.com/buzingbee_/",
    facebook: "https://www.facebook.com/profile.php?id=61562079487441",
    twitter: "https://x.com/BuzingBee_",
    linkedin: "https://www.linkedin.com/company/buzing-bee/",
  },
};

// opens a chat with the main number, with a starter message filled in
export const WHATSAPP_URL = `https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent("Hi BuzingBee, I'm interested in your services.")}`;

export const COLORS = {
  bg: {
    primary: "#0d0c0b",
    card: "#161411",
    section: "#1e1a16",
  },
  accent: {
    DEFAULT: "#e08a2a",
    hover: "#c97b2a",
  },
  text: {
    heading: "#f0ebe3",
    body: "#c8c0b4",
    muted: "#9e9690",
  },
  border: {
    DEFAULT: "#2a2520",
    hover: "#c97b2a",
  },
};

// Menu items point to real, crawlable pages so every indexed URL is reachable through internal links
export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Startup", href: "/startup" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Case Studies", href: "/case-studies" },
  { label: "Blogs", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

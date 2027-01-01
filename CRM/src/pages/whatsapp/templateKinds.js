// What a new template can be, and what can be in it. The limits are Meta's; the server checks the same
// (services/whatsappTemplates.js)
import { BellRing, Contact, Copy, ExternalLink, KeyRound, Megaphone, Phone, PhoneCall, Reply } from "lucide-react";

const CALLS = "Needs WhatsApp calling, which the CRM can't answer yet";
const CALL = {
  kind: "CALL",
  label: "Calling permission request",
  hint: "Ask customers if you can call them on WhatsApp.",
  soon: CALLS,
};
// Drawn pictures (public/demo) for a card with no photo yet
export const DEMO_CARDS = ["dress", "kurta", "shirt"];
// The category, then its kinds. sample: what the phone shows before they write their own
export const CATEGORIES = {
  MARKETING: {
    icon: Megaphone,
    hint: "Offers and news. Send only to people who agreed to get them.",
    ready: true,
    kinds: [
      {
        kind: "",
        label: "Default",
        hint: "A message with a photo or video and your own buttons.",
        goodFor: "Offers, festival wishes, new arrivals, invites",
        change: "Photo or heading, message, small line, buttons",
        sample: {
          media: { type: "IMAGE", demo: "offer" },
          body: "Hi Asha, our *New Year offer* is here. Get 20% off till 10 January.",
          footer: "Reply STOP to stop these offers",
          buttons: [{ type: "URL", text: "Shop now" }, { type: "COPY_CODE" }],
        },
      },
      {
        kind: "CATALOG",
        label: "Catalog",
        hint: "Opens the product catalog you keep at Meta.",
        goodFor: "Showing all your products in one tap",
        change: "Message, small line",
        sample: { media: { type: "IMAGE", demo: "kurta" }, body: "Hi Asha, see everything new in our shop and order on WhatsApp.", buttons: [{ type: "CATALOG" }] },
      },
      CALL,
      {
        kind: "CAROUSEL",
        label: "Carousel",
        hint: "One message with 2 to 10 cards to swipe, each with a photo or video.",
        goodFor: "Several products, rooms, courses or offers together",
        change: "Message, and each card's photo or video, words and buttons",
        sample: {
          body: "Hi Asha, here are this week's best picks for you.",
          cards: ["Summer dress, ₹1,299", "Cotton kurta, ₹899", "Linen shirt, ₹1,099"].map((body, i) => ({ media: { type: "IMAGE", demo: DEMO_CARDS[i] }, body, buttons: [{ type: "URL", text: "Buy now" }] })),
        },
      },
    ],
  },
  UTILITY: {
    icon: BellRing,
    hint: "About something they asked for: an enquiry, order, visit or payment.",
    ready: true,
    kinds: [
      {
        kind: "",
        label: "Default",
        hint: "A message about their order, enquiry or account.",
        goodFor: "Order updates, visit reminders, payment receipts",
        change: "Photo, PDF or heading, message, small line, buttons",
        sample: {
          header: "Your order is on the way",
          body: "Hi Asha, order *A-1025* was sent today. It should reach you by 5 January.",
          buttons: [{ type: "URL", text: "Track shipment" }],
        },
      },
      CALL,
    ],
  },
  AUTHENTICATION: {
    icon: KeyRound,
    hint: "A code to sign in or to confirm a payment.",
    kinds: [
      {
        kind: "CODE",
        label: "One-time passcode",
        hint: "Send a code to check that it is really them.",
        goodFor: "Signing in, confirming a payment or a change",
        change: "When the code ends, the safety line, the button's words",
        sample: { body: "*123456* is your verification code. For your security, do not share this code.", footer: "This code expires in 10 minutes.", buttons: [{ type: "OTP" }] },
      },
    ],
  },
};
export const typeOf = (category, kind) => CATEGORIES[category].kinds.find((k) => k.kind === kind);

// card: can be on a carousel's card
export const BUTTON = {
  QUICK_REPLY: { label: "Custom", hint: "They answer with one tap", icon: Reply, most: 10, card: true },
  URL: { label: "Visit website", hint: "Two at most", icon: ExternalLink, most: 2, card: true },
  VOICE_CALL: { label: "Call on WhatsApp", hint: CALLS, icon: PhoneCall, soon: true },
  PHONE_NUMBER: { label: "Call phone number", hint: "One at most", icon: Phone, most: 1, card: true },
  COPY_CODE: { label: "Copy offer code", hint: "One at most, Marketing only", icon: Copy, most: 1 },
  REQUEST_CONTACT_INFO: { label: "Share contact info", hint: "They send you their number. One at most", icon: Contact, most: 1 },
};
export const FILE = {
  IMAGE: { accept: "image/jpeg,image/png", mb: 5, what: "Choose a photo", hint: "JPG or PNG, 5 MB at most" },
  VIDEO: { accept: "video/mp4", mb: 16, what: "Choose a video", hint: "MP4, 16 MB at most" },
  DOCUMENT: { accept: "application/pdf", mb: 16, what: "Choose a PDF", hint: "PDF, 16 MB at most" },
};
// How long Meta keeps trying to deliver: [seconds, words]
const MINUTE = 60;
export const VALID = {
  UTILITY: {
    off: "Off: Meta keeps trying for 30 days.",
    start: 10 * MINUTE,
    times: [[10 * MINUTE, "10 minutes"], [30 * MINUTE, "30 minutes"], [60 * MINUTE, "1 hour"], [180 * MINUTE, "3 hours"], [360 * MINUTE, "6 hours"], [720 * MINUTE, "12 hours"]],
  },
  AUTHENTICATION: {
    off: "Off: Meta keeps trying for 10 minutes.",
    start: 5 * MINUTE,
    times: [[MINUTE, "1 minute"], [2 * MINUTE, "2 minutes"], [5 * MINUTE, "5 minutes"], [10 * MINUTE, "10 minutes"], [15 * MINUTE, "15 minutes"]],
  },
};
export const validFor = (category, validity) => VALID[category]?.times.find(([seconds]) => seconds === validity)?.[1] || `${validity} seconds`;

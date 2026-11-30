import { FaWhatsapp } from "react-icons/fa6";
import { SITE_CONFIG } from "@/lib/constants";

const MESSAGE = "Hi BuzingBee, I'm interested in your services.";

// Floating WhatsApp contact button, bottom-right on every page. Opens a chat with
// the BuzingBee WhatsApp number (lib/constants.ts) with a starter message filled in.
export default function WhatsAppButton() {
  return (
    <a
      href={`https://wa.me/${SITE_CONFIG.whatsapp}?text=${encodeURIComponent(MESSAGE)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-[80] flex items-center sm:bottom-6 sm:right-6"
    >
      <span className="pointer-events-none mr-3 hidden whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-medium text-[#0b0d14] opacity-0 shadow-lg ring-1 ring-black/5 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block sm:translate-x-2 sm:group-hover:translate-x-0">
        Chat with us
      </span>
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition-transform duration-300 group-hover:scale-105">
        {/* soft pulse ring; off for people who prefer less motion */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#25d366] opacity-40 motion-safe:animate-ping [animation-duration:2.4s]"
        />
        <FaWhatsapp className="relative h-7 w-7" />
      </span>
    </a>
  );
}

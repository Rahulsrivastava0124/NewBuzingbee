import Link from "next/link";
import { SITE_CONFIG } from "@/lib/constants";
import { LEGAL_LINKS } from "@/components/LegalPage";
import {
  FaInstagram,
  FaFacebookF,
  FaXTwitter,
  FaLinkedinIn,
} from "react-icons/fa6";

const FOOTER_GROUPS = [
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Case Studies", href: "/case-studies" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: LEGAL_LINKS,
  },
  {
    title: "Services",
    links: [
      { label: "SEO Services", href: "/services/seo" },
      { label: "AI SEO & GEO", href: "/services/ai-seo-geo" },
      { label: "Social Media Marketing", href: "/services/social-media-marketing" },
      { label: "Google & Meta Ads", href: "/services/performance-marketing" },
      { label: "Website Development", href: "/services/website-development" },
      { label: "Shopify Development", href: "/services/shopify-development" },
      { label: "WhatsApp Automation", href: "/services/whatsapp-automation" },
      { label: "AI Automation", href: "/services/ai-automation" },
      { label: "Digital Marketing in Dhanbad", href: "/services/digital-marketing-agency-dhanbad" },
      { label: "Website Development in Dhanbad", href: "/services/website-development-company-dhanbad" },
    ],
  },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* on phones Company and Legal share a row; Legal gets more room for its longer names */}
        <div className="grid grid-cols-[2fr_3fr] md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10 md:gap-10">
          {/* Brand */}
          <div className="max-md:col-span-2">
            {/* Same logo as the navbar; the dark copy has off-white lettering */}
            <Link href="/" className="mb-4 inline-flex">
              <img
                src="/buzingbee-logo-v2-88.webp"
                alt={`${SITE_CONFIG.name} logo`}
                width={334}
                height={88}
                loading="lazy"
                className="h-11 w-auto dark:hidden"
              />
              <img
                src="/buzingbee-logo-v2-dark-88.webp"
                alt={`${SITE_CONFIG.name} logo`}
                width={334}
                height={88}
                loading="lazy"
                className="hidden h-11 w-auto dark:block"
              />
            </Link>
            <p className="text-textMuted text-sm leading-relaxed">
              BuzingBee is a digital marketing agency in India. We help
              businesses get more customers with SEO, Google and Meta ads,
              websites, branding and AI automation.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-textMuted">
              <li>{SITE_CONFIG.address}</li>
              <li>
                <a
                  href={`tel:${SITE_CONFIG.phoneTel}`}
                  className="hover:text-accent transition-colors"
                >
                  {SITE_CONFIG.phone}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${SITE_CONFIG.altPhoneTel}`}
                  className="hover:text-accent transition-colors"
                >
                  {SITE_CONFIG.altPhone} (alternative)
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="hover:text-accent transition-colors"
                >
                  {SITE_CONFIG.email}
                </a>
              </li>
              <li>{SITE_CONFIG.workingHours}</li>
            </ul>
          </div>

          {/* Company, Legal and Services link groups */}
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className={group.title === "Services" ? "max-md:col-span-2" : undefined}>
              <h3 className="text-textHeading font-bold font-heading mb-4">
                {group.title}
              </h3>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-textMuted text-sm hover:text-accent transition-colors duration-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-textMuted text-sm">
            &copy; {currentYear} {SITE_CONFIG.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a
              href={SITE_CONFIG.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center
                         text-textMuted hover:text-accent hover:border-accent transition-all duration-300"
            >
              <FaInstagram className="w-4 h-4" />
            </a>
            <a
              href={SITE_CONFIG.socials.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center
                         text-textMuted hover:text-accent hover:border-accent transition-all duration-300"
            >
              <FaFacebookF className="w-4 h-4" />
            </a>
            <a
              href={SITE_CONFIG.socials.twitter}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter / X"
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center
                         text-textMuted hover:text-accent hover:border-accent transition-all duration-300"
            >
              <FaXTwitter className="w-4 h-4" />
            </a>
            <a
              href={SITE_CONFIG.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="w-9 h-9 rounded-full border border-border flex items-center justify-center
                         text-textMuted hover:text-accent hover:border-accent transition-all duration-300"
            >
              <FaLinkedinIn className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

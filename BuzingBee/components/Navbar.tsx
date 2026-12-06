"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Phone,
  ArrowUpRight,
  ChevronDown,
} from "lucide-react";
import { NAV_LINKS, SITE_CONFIG } from "@/lib/constants";
import { AUDIT_POPUP_EVENT, openAuditPopup } from "@/lib/audit-popup";
import ServicesMegaMenu from "@/components/ServicesMegaMenu";
import { FaWhatsapp } from "react-icons/fa6";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import AuditEnquiryForm, { useAuditEnquiry } from "@/components/AuditEnquiryForm";
import OfferBar from "@/components/OfferBar";

// homepage sections the menu links to, in page order (used to underline the one in view)
const SECTION_IDS = ["about", "work"];

const THANKS_CLOSE_MS = 6000;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const servicesBtnRef = useRef<HTMLButtonElement>(null);
  const servicesPanelRef = useRef<HTMLDivElement>(null);
  // hover: open on enter; close shortly after the pointer leaves both the button and
  // the menu, so moving across the small gap between them doesn't close it
  const servicesCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenServices = () => {
    if (servicesCloseTimer.current) clearTimeout(servicesCloseTimer.current);
    setServicesOpen(true);
  };
  const hoverCloseServices = () => {
    if (servicesCloseTimer.current) clearTimeout(servicesCloseTimer.current);
    servicesCloseTimer.current = setTimeout(() => setServicesOpen(false), 180);
  };
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const enquiry = useAuditEnquiry("audit-popup");
  const pathname = usePathname();
  const currentPath = pathname || "/";
  const [activeSection, setActiveSection] = useState("");

  // scroll-spy: the active section is the last one whose top has scrolled up to just
  // under the navbar; above the first one, Home is active
  useEffect(() => {
    const update = () => {
      let current = "";
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      setActiveSection(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  const isActiveLink = (href: string) => {
    if (currentPath !== "/") return false;
    if (href === "/") return activeSection === "";
    const id = href.slice(2); // "/#about" → "about"
    return activeSection === id;
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setServicesOpen(false);
  }, [pathname]);

  // services menu closes on outside click or Escape
  useEffect(() => {
    if (!servicesOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (servicesPanelRef.current?.contains(t) || servicesBtnRef.current?.contains(t)) return;
      setServicesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setServicesOpen(false);
        servicesBtnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [servicesOpen]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // other parts of the page open the popup via openAuditPopup() (lib/audit-popup.ts)
  const { prepare, reset, thanksName } = enquiry;
  useEffect(() => {
    const open = (e: Event) => {
      prepare((e as CustomEvent<{ service?: string }>).detail?.service);
      setMobileOpen(false);
      setEnquiryOpen(true);
    };
    window.addEventListener(AUDIT_POPUP_EVENT, open);
    return () => window.removeEventListener(AUDIT_POPUP_EVENT, open);
  }, [prepare]);

  useEffect(() => {
    if (!enquiryOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [enquiryOpen]);

  // thank-you screen closes the popup on its own
  useEffect(() => {
    if (thanksName === null) return;
    const timer = setTimeout(() => setEnquiryOpen(false), THANKS_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [thanksName]);

  // reset to the form once the popup is closed
  useEffect(() => {
    if (!enquiryOpen) reset();
  }, [enquiryOpen, reset]);

  const enquiryModal = (
    <AnimatePresence>
      {enquiryOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-xl rounded-2xl border border-border bg-card p-6 md:p-7 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setEnquiryOpen(false)}
              aria-label="Close enquiry form"
              className="absolute top-3 right-3 inline-flex w-9 h-9 items-center justify-center rounded-full border border-border text-textMuted hover:text-accent hover:border-accent transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <AuditEnquiryForm
              enquiry={enquiry}
              id="audit-popup"
              header={
                <>
                  <h3 className="text-2xl font-bold text-textHeading font-heading pr-8">
                    Get Your Free Audit
                  </h3>
                  <p className="mt-1 text-sm text-textMuted">
                    Share your details and we&apos;ll send you a short plan for growing your business.
                  </p>
                </>
              }
              afterThanks={
                // drains over THANKS_CLOSE_MS, then the popup closes
                <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-border">
                  <motion.div
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: THANKS_CLOSE_MS / 1000, ease: "linear" }}
                    className="h-full bg-accent"
                  />
                </div>
              }
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 font-jakarta transition-all duration-300 ${
          scrolled
            ? "bg-paper/55 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_1px_0_rgba(18,20,28,0.08)]"
            : "bg-transparent"
        }`}
      >
        <OfferBar />
        <nav className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12">
          <div
            className={`flex items-center gap-4 xl:gap-8 transition-[height] duration-300 ${
              scrolled ? "h-14 md:h-16" : "h-14 md:h-20"
            }`}
          >
            {/* Logo */}
            <Link href="/" className="shrink-0">
              <img
                src="/buzingbee-logo-v2-88.webp"
                alt={`${SITE_CONFIG.name} — Digital Marketing & AI`}
                width={334}
                height={88}
                className="h-9 md:h-11 w-auto dark:hidden"
              />
              {/* same logo with off-white lettering for dark mode; lazy so light mode
                  never downloads it (hidden lazy images aren't fetched) */}
              <img
                src="/buzingbee-logo-v2-dark-88.webp"
                alt={`${SITE_CONFIG.name} — Digital Marketing & AI`}
                width={334}
                height={88}
                loading="lazy"
                className="hidden h-9 md:h-11 w-auto dark:block"
              />
            </Link>

            {/* Desktop nav */}
            <div className="hidden xl:flex flex-1 items-center justify-center gap-10 2xl:gap-14 min-w-0">
              {NAV_LINKS.map((link) => {
                const active = isActiveLink(link.href);
                const linkClass = `relative inline-flex items-center gap-1.5 py-2 text-[16px] transition-colors duration-300 ${
                  active
                    ? "font-bold text-ink"
                    : "font-medium text-ink/85 hover:text-ink"
                }`;
                const underline = active && (
                  <span className="absolute left-0 -bottom-1.5 h-[3px] w-full rounded-full bg-[#fdb905]" />
                );

                if (link.label !== "Services") {
                  return (
                    <Link key={link.href} href={link.href} className={linkClass}>
                      {link.label}
                      {underline}
                    </Link>
                  );
                }

                // Services: click opens the full-width services menu below the bar
                return (
                  <button
                    key={link.href}
                    ref={servicesBtnRef}
                    type="button"
                    // hover already opened it; a click must not toggle it shut again
                    onClick={hoverOpenServices}
                    onMouseEnter={hoverOpenServices}
                    onMouseLeave={hoverCloseServices}
                    aria-expanded={servicesOpen}
                    aria-controls="services-menu"
                    className={`${linkClass} rounded-full px-4 -mx-4 ${
                      servicesOpen ? "ring-2 ring-[#fdb905] text-ink" : ""
                    }`}
                  >
                    {link.label}
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`}
                    />
                    {underline}
                  </button>
                );
              })}
            </div>

            {/* CTA + Hamburger */}
            <div className="ml-auto flex items-center gap-3 shrink-0">
              <AnimatedThemeToggler
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:text-[#f5a300] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink [&_svg]:h-5 [&_svg]:w-5"
                title="Switch light / dark theme"
              />
              <button
                type="button"
                onClick={() => openAuditPopup()}
                className="btn-honey hidden xl:inline-flex"
              >
                Get Free Audit
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="xl:hidden text-ink p-2"
                aria-label="Toggle menu"
              >
                {mobileOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </nav>

        {/* Services menu (desktop) */}
        <AnimatePresence>
          {servicesOpen && (
            <motion.div
              id="services-menu"
              ref={servicesPanelRef}
              onMouseEnter={hoverOpenServices}
              onMouseLeave={hoverCloseServices}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 top-full hidden border-y border-ink/10 bg-paper shadow-[0_24px_48px_rgba(18,20,28,0.10)] xl:block"
            >
              <ServicesMegaMenu
                onNavigate={() => setServicesOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="xl:hidden bg-paper/75 backdrop-blur-2xl backdrop-saturate-150 border-t border-[#fdb905]/25 overflow-hidden"
            >
              <div className="px-4 py-6 space-y-2">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)} // same-page section jumps don't change the route
                    className={`relative block text-base py-2 pl-3 rounded-md transition-colors duration-300 ${
                      isActiveLink(link.href)
                        ? "font-bold text-ink bg-[#fdb905]/15"
                        : "font-medium text-ink/85 hover:text-ink"
                    }`}
                  >
                    {isActiveLink(link.href) && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#fdb905]" />
                    )}
                    {link.label}
                  </Link>
                ))}
                <div className="flex items-center gap-3 pt-3">
                  <a
                    href={`tel:${SITE_CONFIG.phone.replace(/\s/g, "")}`}
                    aria-label="Call us"
                    className="btn-light btn-icon"
                  >
                    <Phone className="w-5 h-5" />
                  </a>
                  <a
                    href={`https://wa.me/${SITE_CONFIG.whatsapp}?text=Hi%20BuzingBee%2C%20I%27m%20interested%20in%20your%20services.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp us"
                    className="btn-light btn-icon !text-[#25d366]"
                  >
                    <FaWhatsapp className="w-5 h-5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openAuditPopup()}
                    className="btn-honey flex-1"
                  >
                    Get Free Audit
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {mounted ? createPortal(enquiryModal, document.body) : null}
    </>
  );
}

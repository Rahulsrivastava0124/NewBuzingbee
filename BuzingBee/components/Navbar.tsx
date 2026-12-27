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
  Sparkles,
  Zap,
  BarChart3,
  Clock,
} from "lucide-react";
import { NAV_LINKS, SITE_CONFIG } from "@/lib/constants";
import { AUDIT_POPUP_EVENT, openAuditPopup } from "@/lib/audit-popup";
import ServicesMegaMenu from "@/components/ServicesMegaMenu";
import { FaWhatsapp } from "react-icons/fa6";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import AuditEnquiryForm, { useAuditEnquiry } from "@/components/AuditEnquiryForm";
import OfferBar from "@/components/OfferBar";

const THANKS_CLOSE_MS = 6000;

const AUDIT_IMAGE = "/assets/home/audit-popup.webp";

// what the free audit gives, under the popup's illustration
const AUDIT_PERKS = [
  { icon: Zap, label: "Growth Plan", color: "text-[#f5a400]" },
  { icon: BarChart3, label: "Actionable Insights", color: "text-[#6d3df2] dark:text-[#a78bfa]" },
  { icon: Clock, label: "Quick Response", color: "text-[#6d3df2] dark:text-[#a78bfa]" },
];

// The enquiry popup also opens on its own once per browser session, when the visitor has
// scrolled AUTO_POPUP_SCROLL of the way down a page (not on pages that already have a form).
// Only that automatic opening (or a sent enquiry) uses up the one time: opening it from a
// button does not, so it still comes up once while the visitor scrolls.
const AUTO_POPUP_SCROLL = 0.4;
const AUTO_POPUP_SEEN = "bb-enquiry-popup-auto-shown";
const NO_AUTO_POPUP_PATHS = ["/contact"];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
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

  // the page itself or one under it (/services/seo lights up Services)
  const isActiveLink = (href: string) =>
    currentPath === href || (href !== "/" && currentPath.startsWith(`${href}/`));

  // where the honey bar sits: under the pointer, on Services while its menu is open, else on this page
  const barLink =
    hoveredLink ?? (servicesOpen ? "/services" : NAV_LINKS.find((link) => isActiveLink(link.href))?.href);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll(); // the page can open already scrolled (refresh, back button)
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
    // the popup's picture (md up only), ready before it opens instead of queueing behind the page's
    if (window.matchMedia("(min-width: 768px)").matches) new window.Image().src = AUDIT_IMAGE;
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

  const verificationOpen = useRef(false);
  verificationOpen.current = enquiry.verification !== null;

  // open on its own once per session, at AUTO_POPUP_SCROLL of the page
  useEffect(() => {
    if (NO_AUTO_POPUP_PATHS.includes(currentPath)) return;
    const seen = () => {
      try {
        return Boolean(sessionStorage.getItem(AUTO_POPUP_SEEN));
      } catch {
        return true; // storage blocked: skip rather than risk showing it on every page
      }
    };
    if (seen()) return;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0 || window.scrollY / scrollable < AUTO_POPUP_SCROLL) return;
      window.removeEventListener("scroll", onScroll);
      if (seen()) return; // an enquiry was sent since this page loaded
      try {
        sessionStorage.setItem(AUTO_POPUP_SEEN, "1");
      } catch {}
      prepare();
      setMobileOpen(false);
      setEnquiryOpen(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [currentPath, prepare]);

  useEffect(() => {
    if (!enquiryOpen) return;

    // Escape closes it, except during the WhatsApp OTP step (its own dialog sits on top)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !verificationOpen.current) setEnquiryOpen(false);
    };
    document.addEventListener("keydown", onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [enquiryOpen]);

  // thank-you screen closes the popup on its own
  useEffect(() => {
    if (thanksName === null) return;
    // enquiry sent: don't bring the popup up on its own any more this session
    try {
      sessionStorage.setItem(AUTO_POPUP_SEEN, "1");
    } catch {}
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
          // a click on the dimmed backdrop (not inside the card) closes it
          onClick={(e) => {
            if (e.target === e.currentTarget) setEnquiryOpen(false);
          }}
          className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-sm flex overflow-y-auto overscroll-contain p-4"
        >
          {/* Two panels from md up: the offer on the left (lavender, deep purple in dark mode),
              the form on the right. Phones get the offer's heading only, then the form. The
              backdrop scrolls when the card is taller than the screen, not the card itself:
              a scrolling card would clip the form's dropdowns. */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-popup-title"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative m-auto grid w-full max-w-[860px] rounded-[24px] border border-border bg-card shadow-2xl md:grid-cols-[0.9fr_1.1fr]"
          >
            <button
              type="button"
              onClick={() => setEnquiryOpen(false)}
              aria-label="Close enquiry form"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-textMuted shadow-sm transition-colors hover:border-accent hover:text-accent"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative overflow-hidden rounded-t-[23px] bg-gradient-to-br from-[#f3eeff] via-[#f7f3ff] to-[#fdfbff] px-6 pb-6 pt-6 text-ink dark:from-[#2c2150] dark:via-[#251d42] dark:to-[#1f1a33] md:rounded-l-[23px] md:rounded-r-[96px] md:px-7 md:pb-6 md:pt-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6d3df2]/10 px-3 py-1 text-[13px] font-semibold text-[#5b2fd6] dark:bg-[#a78bfa]/20 dark:text-[#cbb8ff]">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                Free Business Audit
              </span>
              <h2 id="audit-popup-title" className="mt-4 pr-10 text-[22px] font-bold leading-tight md:pr-0 md:text-[24px]">
                Get Your Free Audit
              </h2>
              <span aria-hidden="true" className="mt-2.5 block h-1 w-16 rounded-full bg-[#fdb905]" />
              <p className="mt-3 max-w-[34ch] text-[14px] leading-relaxed text-[#4a4d5a] dark:text-[#c8cbd4]">
                Share a few details and we&apos;ll send you a custom growth plan for your business.
              </p>
              <img
                src={AUDIT_IMAGE}
                alt=""
                width={600}
                height={348}
                fetchPriority="high"
                className="mt-4 hidden w-full max-w-[280px] md:block"
              />
              <ul className="mt-4 hidden grid-cols-3 divide-x divide-[#6d3df2]/20 dark:divide-[#a78bfa]/25 text-center md:grid">
                {AUDIT_PERKS.map(({ icon: Icon, label, color }) => (
                  <li key={label} className="flex flex-col items-center gap-1.5 px-2">
                    <Icon aria-hidden="true" className={`h-5 w-5 ${color}`} />
                    <span className="text-[12px] font-semibold leading-tight">{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* from md up the form fills the panel's height: taller fields, rows spread out */}
            <div className="flex flex-col justify-center px-6 pb-6 pt-2 md:px-7 md:py-8 md:[&_[role=combobox]]:py-3.5 md:[&_form]:mt-6 md:[&_form]:flex-1 md:[&_form]:content-between md:[&_input]:py-3.5">
              <AuditEnquiryForm
                enquiry={enquiry}
                id="audit-popup"
                header={
                  // desktop only: on phones the offer's heading sits right above the form already
                  <div className="hidden md:block">
                    <h3 className="pr-10 text-[21px] font-bold text-textHeading">Tell Us About Your Business</h3>
                    <span aria-hidden="true" className="mt-2.5 block h-1 w-14 rounded-full bg-[#fdb905]" />
                  </div>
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* layoutRoot: the bar's slide is measured inside this fixed header, not against the scrolled page */}
      <motion.header
        layoutRoot
        // always solid: a see-through header let page text show behind the menu whenever the page was
        // scrolled before the scripts had loaded
        className={`fixed top-0 left-0 right-0 z-50 bg-paper font-jakarta ${
          scrolled ? "shadow-[0_1px_0_rgba(18,20,28,0.08)]" : ""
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
            <div
              onMouseLeave={() => setHoveredLink(null)}
              className="hidden xl:flex flex-1 items-center justify-center gap-7 2xl:gap-9 min-w-0"
            >
              {NAV_LINKS.map((link) => {
                const active = isActiveLink(link.href);
                const linkClass = `relative inline-flex items-center gap-1.5 py-2 text-[16px] transition-colors duration-300 ${
                  active
                    ? "font-bold text-ink"
                    : "font-medium text-ink/85 hover:text-ink"
                }`;
                const underline = barLink === link.href && (
                  <motion.span
                    layoutId="nav-bar"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute left-0 bottom-1.5 h-[3px] w-full rounded-full bg-[#fdb905]"
                  />
                );

                if (link.label !== "Services") {
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onMouseEnter={() => setHoveredLink(link.href)}
                      aria-current={active ? "page" : undefined}
                      className={linkClass}
                    >
                      {link.href === "/startup" ? (
                        <span className="text-run-gradient font-bold">{link.label}</span>
                      ) : (
                        link.label
                      )}
                      {underline}
                    </Link>
                  );
                }

                // Services: opens the floating services menu below the bar
                return (
                  <button
                    key={link.href}
                    ref={servicesBtnRef}
                    type="button"
                    // hover already opened it; a click must not toggle it shut again
                    onClick={hoverOpenServices}
                    onMouseEnter={() => {
                      setHoveredLink(link.href);
                      hoverOpenServices();
                    }}
                    onMouseLeave={hoverCloseServices}
                    aria-expanded={servicesOpen}
                    aria-controls="services-menu"
                    className={linkClass}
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
              // the gap under the bar is padding, so the pointer can cross it without closing the menu
              className="absolute inset-x-0 top-full mx-auto hidden max-w-[1060px] pt-1 xl:block"
            >
              <div className="overflow-hidden rounded-3xl border border-ink/10 bg-paper shadow-[0_24px_48px_rgba(18,20,28,0.14)]">
                <ServicesMegaMenu onNavigate={() => setServicesOpen(false)} />
              </div>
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
              className="xl:hidden bg-paper border-t border-[#fdb905]/25 overflow-hidden"
            >
              <div className="px-4 py-6 space-y-2">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActiveLink(link.href) ? "page" : undefined}
                    onClick={() => setMobileOpen(false)} // a tap on the current page doesn't change the route
                    className={`relative block text-base py-2 pl-3 rounded-md transition-colors duration-300 ${
                      isActiveLink(link.href)
                        ? "font-bold text-ink bg-[#fdb905]/15"
                        : "font-medium text-ink/85 hover:text-ink"
                    }`}
                  >
                    {isActiveLink(link.href) && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#fdb905]" />
                    )}
                    {link.href === "/startup" ? (
                      <span className="text-run-gradient font-bold">{link.label}</span>
                    ) : (
                      link.label
                    )}
                  </Link>
                ))}
                <div className="flex items-center gap-3 pt-3">
                  <a
                    href={`tel:${SITE_CONFIG.phoneTel}`}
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
      </motion.header>
      {mounted ? createPortal(enquiryModal, document.body) : null}
    </>
  );
}

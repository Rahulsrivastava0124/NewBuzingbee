"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, CheckCircle, ChevronDown, Layers, Lock, Mail, MapPin, User, Wallet, XCircle, type LucideIcon } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import TurnstileWidget, { TURNSTILE_SITE_KEY } from "@/components/TurnstileWidget";
import OtpVerifyDialog, { type EnquiryVerification } from "@/components/OtpVerifyDialog";
import ThankYouCard from "@/components/ThankYouCard";

/*
 * The free-audit enquiry: form (name, WhatsApp, email, city, service, budget), Turnstile check,
 * WhatsApp OTP step and thank-you screen.
 * Used by the navbar popup and the homepage "Book a call" section.
 *
 * State lives in useAuditEnquiry() so the owner decides how long it lasts (the popup keeps
 * a half-filled form between openings); <AuditEnquiryForm> only renders it.
 */

const ENQUIRY_API_URL = process.env.NEXT_PUBLIC_API_BASE_URL
  ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/enquiries/submit`
  : "https://api.buzingbee.com/api/enquiries/submit";

const EMPTY_FORM = { name: "", email: "", phone: "", city: "", service: "", budget: "", message: "" };

// What the free audit should cover: BuzingBee's services, with the same values as
// the contact form so the admin panel labels them the same way
export const AUDIT_OPTIONS = [
  { value: "web-development", label: "Web Development" },
  { value: "mobile-app", label: "Mobile App Development" },
  { value: "ai-ml", label: "AI & ML Development" },
  { value: "seo", label: "SEO Optimization" },
  { value: "social-media", label: "Social Media Marketing" },
  { value: "ppc", label: "Google & Meta Ads" },
  { value: "email-marketing", label: "Email Marketing" },
  { value: "branding", label: "Brand Identity & Logo" },
  { value: "ecommerce", label: "E-Commerce Solutions" },
  { value: "other", label: "Other" },
];

// Rough budget, saved in the enquiry's own budget field so the admin panel shows it
export const BUDGET_OPTIONS = [
  { value: "Under ₹25,000", label: "Under ₹25,000" },
  { value: "₹25,000 – ₹50,000", label: "₹25,000 – ₹50,000" },
  { value: "₹50,000 – ₹1 lakh", label: "₹50,000 – ₹1 lakh" },
  { value: "₹1 lakh – ₹3 lakh", label: "₹1 lakh – ₹3 lakh" },
  { value: "Above ₹3 lakh", label: "Above ₹3 lakh" },
  { value: "Not sure yet", label: "Not sure yet" },
];

type SubmitState = "idle" | "submitting" | "success" | "error";

// `source` tells the admin panel where the lead came from; `note` (e.g. a requested call
// time) is put at the top of the message that is sent
export function useAuditEnquiry(source: string, note?: string) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [submitMessage, setSubmitMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [verification, setVerification] = useState<EnquiryVerification | null>(null);
  // first name of the last verified enquiry; non-null switches to the thank-you screen
  const [thanksName, setThanksName] = useState<string | null>(null);
  const submittedName = useRef("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // the service and budget pickers are custom listboxes, so the browser can't enforce `required` on them
    if (!form.service) {
      setSubmitState("error");
      setSubmitMessage("Please choose which service you need an audit for.");
      return;
    }
    if (!form.budget) {
      setSubmitState("error");
      setSubmitMessage("Please choose your budget.");
      return;
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setSubmitState("error");
      setSubmitMessage("Please complete the verification below.");
      return;
    }

    setSubmitState("submitting");
    setSubmitMessage("");

    try {
      const response = await fetch(ENQUIRY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          service: form.service,
          budget: form.budget,
          // the API has no city field and needs a message: both go in the message text
          message: [
            note,
            form.message,
            `Service: ${AUDIT_OPTIONS.find((o) => o.value === form.service)?.label ?? form.service}`,
            `Budget: ${form.budget}`,
            `City: ${form.city.trim()}`,
          ]
            .filter(Boolean)
            .join("\n\n"),
          source,
          captchaToken,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message || "Failed to submit enquiry");

      setSubmitState("success");
      setSubmitMessage(payload?.message || "Thank you! We'll be in touch shortly with your audit.");
      submittedName.current = form.name.trim().split(/\s+/)[0] || "";
      setForm(EMPTY_FORM);
      // second step: WhatsApp OTP marks the saved lead as verified
      if (payload?.verification?.required) setVerification(payload.verification);
    } catch (error) {
      setSubmitState("error");
      setSubmitMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setCaptchaReset((n) => n + 1); // a token can only be used once
    }
  };

  // OTP step finished (verified) or skipped: thank-you screen, or back to the form
  const otpDone = (verified: boolean) => {
    setVerification(null);
    if (verified) {
      setSubmitMessage("Thank you! Your number is verified. We'll be in touch shortly with your audit.");
      setThanksName(submittedName.current);
    }
  };

  // prefill the message with a service, clear the last result (a send still in flight reports back)
  const prepare = useCallback((service?: string) => {
    // always replaced: the form doesn't show the message, so an earlier pick would go out unseen
    setForm((prev) => ({ ...prev, message: service ? `I'm interested in ${service}.` : "" }));
    setSubmitState((state) => (state === "submitting" ? state : "idle"));
    setSubmitMessage("");
  }, []);

  // back to the form; an unverified lead stays saved, just unverified
  const reset = useCallback(() => {
    setThanksName(null);
    setVerification(null);
  }, []);

  return {
    form,
    setForm,
    submitState,
    submitMessage,
    captchaReset,
    setCaptchaToken,
    verification,
    thanksName,
    submit,
    otpDone,
    prepare,
    reset,
  };
}

export type AuditEnquiry = ReturnType<typeof useAuditEnquiry>;

const FIELD =
  "w-full rounded-xl border border-border bg-bgPrimary py-2.5 pl-11 pr-3 text-sm text-textHeading placeholder:text-textMuted outline-none transition-colors focus:border-accent";

// a field's leading icon, drawn over the input's left padding
function FieldIcon({ icon: Icon }: { icon: LucideIcon | typeof FaWhatsapp }) {
  return <Icon aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-textMuted" />;
}

type Props = {
  enquiry: AuditEnquiry;
  // unique per page, for the select's label
  id: string;
  // shown above the form (not on the OTP or thank-you screens)
  header?: ReactNode;
  // shown under the thank-you card
  afterThanks?: ReactNode;
  submitLabel?: string;
};

type Option = { value: string; label: string };

// Styled dropdown for the service and the budget (a native <select> list can't be themed). ARIA listbox
// pattern: arrows/Home/End move, Enter/Space picks, Escape closes, typing a letter jumps.
// Opens upward when there isn't room below (popup on small screens, bottom of a card).
function OptionSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  label,
  icon,
  alignRight,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder: string;
  label: string;
  icon: LucideIcon;
  // right-hand column: the list is wider than the field, so it grows to the left
  alignRight?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const selected = options.find((o) => o.value === value);

  const show = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) setUp(window.innerHeight - r.bottom < 300 && r.top > window.innerHeight - r.bottom);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (i: number) => {
    onChange(options[i].value);
    setOpen(false);
    button.current?.focus();
  };

  // close on an outside click
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [open]);

  // keep the highlighted option in view
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "ArrowDown") setActive((i) => Math.min(last, i + 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Tab") return;
    } else if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const at = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(k));
      const i = at >= 0 ? at : options.findIndex((o) => o.label.toLowerCase().startsWith(k));
      if (i >= 0) setActive(i);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={wrap} className="relative">
      <span id={`${id}-label`} className="sr-only">
        {label}
      </span>
      <FieldIcon icon={icon} />
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}`}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={`${FIELD} flex items-center justify-between gap-2 text-left ${open ? "border-accent" : ""} ${
          selected ? "" : "text-textMuted"
        }`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-textMuted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            initial={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={`absolute left-0 right-0 ${alignRight ? "sm:left-auto" : "sm:right-auto"} z-30 max-h-64 overflow-y-auto [scrollbar-width:thin] rounded-xl border border-border bg-card p-1.5 shadow-[0_18px_40px_rgba(18,20,28,0.16)] sm:min-w-[max(100%,260px)] ${
              up ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top"
            }`}
          >
            {options.map((o, i) => {
              const isSel = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(i)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    i === active ? "bg-accent/15 text-textHeading" : "text-textHeading"
                  } ${isSel ? "font-semibold" : ""}`}
                >
                  {o.label}
                  {isSel && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AuditEnquiryForm({
  enquiry,
  id,
  header,
  afterThanks,
  submitLabel = "Request My Free Audit",
}: Props) {
  const { form, setForm, submitState, submitMessage, verification, thanksName } = enquiry;
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const pickFor = (key: "service" | "budget") => (v: string) => setForm((prev) => ({ ...prev, [key]: v }));

  if (thanksName !== null) {
    return (
      <div className="flex flex-col items-center">
        <ThankYouCard name={thanksName} />
        {afterThanks}
      </div>
    );
  }

  if (verification) {
    // second step, in place of the form: WhatsApp OTP
    return (
      <div className="pt-2">
        <OtpVerifyDialog inline verification={verification} onClose={enquiry.otpDone} />
      </div>
    );
  }

  return (
    <>
      {header}
      {/* two columns from sm up: name | WhatsApp, email | city, service | budget */}
      <form onSubmit={enquiry.submit} className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <div className="relative">
          <FieldIcon icon={User} />
          <input type="text" required autoComplete="name" placeholder="Your Name *" aria-label="Your name" value={form.name} onChange={set("name")} className={FIELD} />
        </div>
        <div className="relative">
          <FieldIcon icon={FaWhatsapp} />
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            pattern="(\+?91[\s\-]?|0)?[6-9][0-9]{4}[\s\-]?[0-9]{5}"
            title="10-digit mobile number"
            placeholder="WhatsApp Number *"
            aria-label="WhatsApp number"
            value={form.phone}
            onChange={set("phone")}
            className={FIELD}
          />
        </div>
        <div className="relative">
          <FieldIcon icon={Mail} />
          <input type="email" required autoComplete="email" placeholder="Email Address *" aria-label="Email address" value={form.email} onChange={set("email")} className={FIELD} />
        </div>
        <div className="relative">
          <FieldIcon icon={MapPin} />
          <input type="text" required autoComplete="address-level2" placeholder="Your City *" aria-label="Your city" value={form.city} onChange={set("city")} className={FIELD} />
        </div>
        <OptionSelect
          id={`${id}-service`}
          value={form.service}
          onChange={pickFor("service")}
          options={AUDIT_OPTIONS}
          placeholder="Select Service *"
          label="Which service do you need an audit for?"
          icon={Layers}
        />
        <OptionSelect
          id={`${id}-budget`}
          value={form.budget}
          onChange={pickFor("budget")}
          options={BUDGET_OPTIONS}
          placeholder="Your Budget *"
          label="Your budget"
          icon={Wallet}
          alignRight
        />
        {/* no free-text box here (only the contact page has one); `message` still carries
            the service the visitor came from and, in the booking section, the requested time */}

        <div className="empty:hidden sm:col-span-2">
          <TurnstileWidget onToken={enquiry.setCaptchaToken} resetSignal={enquiry.captchaReset} />
        </div>

        <button
          type="submit"
          disabled={submitState === "submitting"}
          className="btn-honey mt-1.5 h-12 w-full text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
        >
          {submitState === "submitting" ? "Sending…" : submitLabel}
          {submitState !== "submitting" && <ArrowRight aria-hidden="true" className="h-5 w-5" />}
        </button>
        <p className="flex items-center justify-center gap-2 text-[13px] text-textMuted sm:col-span-2">
          <Lock aria-hidden="true" className="h-4 w-4" />
          Your information is 100% confidential.
        </p>

        {submitState === "success" && (
          <p role="status" className="flex items-start gap-2 rounded-xl bg-green-500/10 px-4 py-3 text-sm text-green-700 dark:text-green-400 sm:col-span-2">
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {submitMessage}
          </p>
        )}
        {submitState === "error" && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400 sm:col-span-2">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {submitMessage}
          </p>
        )}
      </form>
    </>
  );
}

"use client";

import GradientTitle from "@/components/GradientTitle";
import OfficeMap from "@/components/OfficeMap";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle,
  AlertCircle,
  X,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { SITE_CONFIG, WHATSAPP_URL } from "@/lib/constants";
import TurnstileWidget, { TURNSTILE_SITE_KEY } from "@/components/TurnstileWidget";
import OtpVerifyDialog, { type EnquiryVerification } from "@/components/OtpVerifyDialog";
import ThankYouCard from "@/components/ThankYouCard";

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
}

const ENQUIRY_API_URL = process.env.NEXT_PUBLIC_API_BASE_URL
  ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/enquiries/submit`
  : "https://api.buzingbee.com/api/enquiries/submit";

export default function ContactPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<ContactFormData>();

  const [submitState, setSubmitState] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [submitMessage, setSubmitMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [verification, setVerification] = useState<EnquiryVerification | null>(null);
  // first name of the last verified enquiry; non-null opens the thank-you modal
  const [thanksName, setThanksName] = useState<string | null>(null);
  const submittedName = useRef("");

  const onSubmit = async (data: ContactFormData) => {
    setSubmitState("idle");
    setSubmitMessage("");

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setSubmitState("error");
      setSubmitMessage("Please complete the verification below.");
      return;
    }

    // plan and service buttons link here as /contact?plan=…&service=…: pass the choice on to the team
    const asked = new URLSearchParams(window.location.search);
    const message = [
      data.message.trim(),
      ...["plan", "service"].map((k) => asked.get(k) && `Asked about ${k}: ${asked.get(k)!.slice(0, 100)}`),
    ]
      .filter(Boolean)
      .join("\n\n");

    try {
      const res = await fetch(ENQUIRY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          // the API needs a message; here it is optional
          message: message || "No message (contact form)",
          source: "contact-form",
          captchaToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Submission failed");
      setSubmitState("success");
      setSubmitMessage(
        json.message || "Thank you! We'll get back to you within 24 hours.",
      );
      submittedName.current = data.name.trim().split(/\s+/)[0] || "";
      reset();
      // second step: WhatsApp OTP marks the saved lead as verified
      if (json.verification?.required) setVerification(json.verification);
      setCaptchaReset((n) => n + 1); // a token can only be used once
    } catch (err: unknown) {
      setCaptchaReset((n) => n + 1);
      setSubmitState("error");
      setSubmitMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const contactInfo = [
    { icon: MapPin, label: "Address", value: SITE_CONFIG.address },
    {
      icon: Phone,
      label: "Phone",
      value: SITE_CONFIG.phone,
      href: `tel:${SITE_CONFIG.phoneTel}`,
    },
    {
      icon: Phone,
      label: "Alternative phone",
      value: SITE_CONFIG.altPhone,
      href: `tel:${SITE_CONFIG.altPhoneTel}`,
    },
    {
      icon: Mail,
      label: "Email",
      value: SITE_CONFIG.email,
      href: `mailto:${SITE_CONFIG.email}`,
    },
    { icon: Clock, label: "Working Hours", value: SITE_CONFIG.workingHours },
  ];

  const inputClasses =
    "w-full bg-bgSection border border-border rounded-[14px] px-4 py-3 text-textBody text-sm placeholder:text-textMuted/50 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all duration-300";

  return (
    <>
      {/* Hero */}
      <section className="pt-32 md:pt-40 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute top-20 right-0 w-72 h-72 bg-accent/10 rounded-full blur-[120px]" />
        <div className="container-max relative z-10">
          <span className="inline-block bg-accent/10 text-accent text-sm font-semibold px-4 py-1.5 rounded-full mb-4 border border-accent/20">
            Let&apos;s Talk
          </span>
          <h1 className="heading-page">
            Contact <span className="text-gradient">Us</span>
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Tell us about your business and what you need. Call, message us on
            WhatsApp or fill in the form, whichever is easier for you.
          </p>
          <div className="btn-row mt-6 flex flex-wrap justify-center gap-3">
            <a href={`tel:${SITE_CONFIG.phoneTel}`} className="btn-honey">
              <Phone className="h-5 w-5" aria-hidden="true" />
              Call {SITE_CONFIG.phone}
            </a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-light">
              <FaWhatsapp className="h-5 w-5 text-[#25d366]" aria-hidden="true" />
              <span><span className="max-sm:hidden">Chat on </span>WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      {/* Form + Info */}
      <section className="section-padding pt-4">
        <div className="container-max grid grid-cols-1 lg:grid-cols-5 gap-8 md:gap-12">
          {/* Form */}
          <div
            className="self-start lg:col-span-3 bg-card border border-border rounded-[14px] p-6 md:p-10"
          >
            <h2 className="heading-sub mb-6">
              <GradientTitle>Send Us a Message</GradientTitle>
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <input
                    {...register("name", { required: "Name is required" })}
                    placeholder="Your Name *"
                    className={inputClasses}
                  />
                  {errors.name && (
                    <p className="text-red-400 text-xs mt-1">
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    {...register("phone", {
                      required: "WhatsApp number is required",
                      pattern: {
                        value: /^(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/,
                        message: "Enter a valid 10-digit mobile number",
                      },
                    })}
                    placeholder="WhatsApp Number *"
                    className={inputClasses}
                  />
                  {errors.phone && (
                    <p className="text-red-400 text-xs mt-1">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <input
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Invalid email",
                      },
                    })}
                    placeholder="Your Email *"
                    className={inputClasses}
                  />
                  {errors.email && (
                    <p className="text-red-400 text-xs mt-1">
                      {errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <select {...register("service", { required: "Please choose a service" })} aria-label="Service" className={inputClasses}>
                    <option value="">Select Service *</option>
                    <option value="web-development">Web Development</option>
                    <option value="mobile-app">Mobile App Development</option>
                    <option value="ai-ml">AI & ML Development</option>
                    <option value="seo">SEO Optimization</option>
                    <option value="social-media">Social Media Marketing</option>
                    <option value="ppc">Google & Meta Ads</option>
                    <option value="email-marketing">Email Marketing</option>
                    <option value="branding">Brand Identity & Logo</option>
                    <option value="ecommerce">E-Commerce Solutions</option>
                    <option value="other">Other</option>
                    <option value="support">Support for my project</option>
                  </select>
                  {errors.service && (
                    <p className="text-red-400 text-xs mt-1">
                      {errors.service.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <textarea
                  {...register("message", {
                    // support without a word on what is wrong can't be answered
                    validate: (text, form) => form.service !== "support" || Boolean(text.trim()) || "Please tell us what you need help with",
                  })}
                  placeholder={watch("service") === "support" ? "What do you need help with? *" : "Tell us about your project (optional)"}
                  rows={4}
                  className={inputClasses}
                />
                {errors.message && (
                  <p className="text-red-400 text-xs mt-1">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <TurnstileWidget
                onToken={setCaptchaToken}
                resetSignal={captchaReset}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full gap-2 disabled:opacity-50"
              >
                {isSubmitting ? "Sending..." : "Send Message"}{" "}
                <Send className="w-4 h-4" />
              </button>

              {submitState === "success" && (
                <div className="flex items-start gap-3 bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-3 text-green-400 text-sm">
                  <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  {submitMessage}
                </div>
              )}
              {submitState === "error" && (
                <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  {submitMessage}
                </div>
              )}
            </form>
            <OtpVerifyDialog
              verification={verification}
              onClose={(verified) => {
                setVerification(null);
                if (verified) setThanksName(submittedName.current);
                setSubmitState("success");
                setSubmitMessage(
                  verified
                    ? "Thank you! Your number is verified and we'll get back to you within 24 hours."
                    : "Thank you! We'll get back to you within 24 hours.",
                );
              }}
            />
            {thanksName !== null && (
              <div
                className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="thank-you-title"
                onClick={(e) => e.target === e.currentTarget && setThanksName(null)}
              >
                <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => setThanksName(null)}
                    aria-label="Close"
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-textMuted transition-colors hover:border-accent hover:text-accent"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <ThankYouCard name={thanksName} />
                  <button type="button" onClick={() => setThanksName(null)} className="btn-primary mt-2 w-full">
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Contact Info */}
          <div
            className="lg:col-span-2 space-y-6"
          >
            <div className="bg-card border border-border rounded-[14px] p-6 md:p-8">
              <h3 className="text-xl font-bold text-textHeading font-heading mb-6">
                Get In Touch
              </h3>
              <div className="space-y-5">
                {contactInfo.map((info) => (
                  <div key={info.label} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                      <info.icon className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <div className="text-textMuted text-xs mb-0.5">
                        {info.label}
                      </div>
                      {info.href ? (
                        <a
                          href={info.href}
                          className="text-textBody text-sm hover:text-accent transition-colors"
                        >
                          {info.value}
                        </a>
                      ) : (
                        <div className="text-textBody text-sm">
                          {info.value}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border rounded-[14px] overflow-hidden h-64">
              <OfficeMap />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

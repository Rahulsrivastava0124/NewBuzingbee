"use client";

import GradientTitle from "@/components/GradientTitle";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import AuditButton from "@/components/AuditButton";
import { WHATSAPP_URL } from "@/lib/constants";

export default function CTABanner() {
  return (
    <section className="section-padding relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-accent/5 to-transparent" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-[100px]" />
      <motion.div
        initial={{ y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="container-max relative z-10 text-center"
      >
        <h2 className="heading-section mb-4">
          <GradientTitle>Ready to Grow Your Business?</GradientTitle>
        </h2>
        <p className="text-textBody text-base md:text-lg max-w-xl mx-auto mb-8 leading-relaxed">
          Tell us about your business and we&apos;ll suggest a clear plan for
          your marketing, website or automation.
        </p>
        <div className="btn-row flex flex-wrap justify-center gap-3">
          <AuditButton className="btn-primary gap-2">
            <ArrowRight className="w-5 h-5" />
          </AuditButton>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-light">
            <FaWhatsapp className="h-5 w-5 text-[#25d366]" aria-hidden="true" />
            <span><span className="max-[350px]:hidden">Chat on </span>WhatsApp</span>
          </a>
        </div>
      </motion.div>
    </section>
  );
}

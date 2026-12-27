"use client";

import GradientTitle from "@/components/GradientTitle";
import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { SITE_CONFIG } from "@/lib/constants";
import { openAuditPopup } from "@/lib/audit-popup";
import { WRAP } from "./shared";

gsap.registerPlugin(ScrollTrigger);

/*
 * 15. Final CTA (the site footer follows from the root layout). GSAP scales the honey
 * panel up from a rounded card as it scrolls in; Framer Motion staggers the copy and
 * gives the buttons a little spring.
 */
export default function FinalCTA() {
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        el,
        { scale: 0.9, borderRadius: 64 },
        {
          scale: 1,
          borderRadius: 32,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "top 40%", scrub: true },
        },
      );
    });
    return () => mm.revert();
  }, []);

  const item = {
    hidden: { y: 24 },
    show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.1 * i, duration: 0.6 } }),
  };

  return (
    <section aria-labelledby="cta-heading" className="bg-paper py-10 lg:py-12">
      <div className={WRAP}>
        <div ref={panelRef} className="relative overflow-hidden rounded-[32px] bg-[#fdb905] px-6 py-12 text-center sm:px-12 lg:py-16">
          {/* honeycomb-ish rings */}
          <span aria-hidden="true" className="absolute -left-20 -top-20 h-64 w-64 rounded-full border-[28px] border-[#12141c]/5" />
          <span aria-hidden="true" className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full border-[36px] border-white/20" />
          {/* wide screens only, where it stays clear of the text */}
          <Image
            src="/assets/home/final-cta-bee.webp"
            alt=""
            width={700}
            height={700}
            sizes="260px"
            className="absolute bottom-8 right-10 hidden h-auto w-[260px] xl:block"
          />
          <motion.div initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.5 }} className="relative">
            <motion.p custom={0} variants={item} className="text-[14px] font-semibold uppercase tracking-[0.12em] text-[#12141c]/70">
              Free growth consultation
            </motion.p>
            <motion.h2
              id="cta-heading"
              custom={0}
              variants={item}
              className="mx-auto mt-4 max-w-[22ch] text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-[#12141c] sm:text-[28px] lg:text-[30px]"
            >
              <GradientTitle on="honey">Ready to Get More Customers Online?</GradientTitle>
            </motion.h2>
            <motion.p custom={1} variants={item} className="mx-auto mt-5 max-w-[52ch] text-[18px] leading-relaxed text-[#12141c]/80">
              Tell us about your business and what you want to achieve. We&apos;ll look at where you stand today and
              suggest a plan, free and with no obligation.
            </motion.p>
            <motion.div custom={2} variants={item} className="btn-row mt-8 flex flex-wrap justify-center gap-4">
              <motion.button
                type="button"
                onClick={() => openAuditPopup()}
                whileHover={reduce ? undefined : { scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-full bg-[#12141c] px-7 py-4 font-semibold text-white"
              >
                Get Free Audit
                <ArrowUpRight className="h-5 w-5" />
              </motion.button>
              <motion.a
                href={`https://wa.me/${SITE_CONFIG.whatsapp}`}
                target="_blank"
                rel="noopener"
                whileHover={reduce ? undefined : { scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#15803d] bg-[#15803d] px-7 py-4 font-semibold text-white shadow-[0_10px_24px_rgba(21,128,61,0.3)] transition-colors hover:border-[#166534] hover:bg-[#166534]"
              >
                <FaWhatsapp className="h-5 w-5" />
                <span><span className="max-sm:hidden">Chat on </span>WhatsApp</span>
              </motion.a>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

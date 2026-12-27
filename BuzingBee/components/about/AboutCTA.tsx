import GradientTitle from "@/components/GradientTitle";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import AuditButton from "@/components/AuditButton";
import { SITE_CONFIG } from "@/lib/constants";

export default function AboutCTA() {
  return (
    <section className="section-padding">
      <div className="container-max">
        <div className="relative overflow-hidden rounded-[32px] border border-border bg-card px-6 py-10 md:px-10 lg:px-14 lg:py-14">
          <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-accent/5 to-transparent" />
          <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_320px] items-center">
            <div>
              <div className="inline-flex items-center rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent">
                Your ambition. Our expertise. Shared growth.
              </div>
              <h2 className="heading-section mt-5">
                <GradientTitle>Great Businesses Deserve Great Digital Strategies</GradientTitle>
              </h2>
              <p className="mt-4 max-w-2xl text-textBody text-base md:text-lg leading-relaxed">
                Starting a new brand, entering a new market or growing the one you
                have? Tell us your goal and we&apos;ll plan the next step with you.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <AuditButton className="btn-primary gap-2">
                  <ArrowRight className="w-4 h-4" />
                </AuditButton>
                <Link href={`tel:${SITE_CONFIG.phoneTel}`} className="btn-outline gap-2">
                  Call Us <Phone className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[320px]">
              <div className="img-fade relative aspect-[4/4.5] overflow-hidden rounded-[28px] border border-border bg-card shadow-xl">
                <Image
                  src="/assets/about/about-cta.webp"
                  alt="BuzingBee strategist and a business owner agreeing on a growth plan over a laptop"
                  fill
                  sizes="320px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

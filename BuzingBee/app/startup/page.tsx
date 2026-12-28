import GradientTitle from "@/components/GradientTitle";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SiFacebook, SiInstagram } from "react-icons/si";
import { PlanLogos, ServiceIcon, StartupBuilder, StartupCombos } from "@/components/startup/StartupPlans";
import FinalCTA from "@/components/home/FinalCTA";
import HomeFAQ from "@/components/home/HomeFAQ";
import { WRAP, SectionIntro } from "@/components/home/shared";
import {
  CUSTOMER_CHECKS,
  STARTUP_COMBOS,
  STARTUP_FAQS,
  STARTUP_REASONS,
  STARTUP_TERMS,
  STARTUP_TIMELINE,
  WEBSITE_FROM,
  comboTotal,
  rupees,
} from "@/lib/startupPlans";

// hero steps: each stage is a taller honey block than the last
const STEP_HEIGHTS = [
  "h-[190px] sm:h-[210px] lg:h-[max(210px,32vh)]",
  "h-[260px] sm:h-[290px] lg:h-[max(290px,44vh)]",
  "h-[330px] sm:h-[370px] lg:h-[max(370px,56vh)]",
];

export default function StartupPlanPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-paper font-jakarta">
        {/* WRAP comes from a client file, so here it can only be passed as a whole className, not joined to others */}
        <div className={WRAP}>
          <div className="grid min-h-[90vh] items-center gap-12 pb-12 pt-32 md:pt-40 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-16">
            <div>
              <h1 className="text-[34px] font-bold leading-[1.22] tracking-[-0.03em] text-ink sm:text-[40px] lg:text-[clamp(30px,3vw,46px)]">
                {/* two lines from tablet up; phones wrap on their own so the text stays large */}
                <span className="sm:block sm:whitespace-nowrap">Startup Plans for New Brands</span>{" "}
                <span className="sm:block">
                  on a <span className="text-gradient whitespace-nowrap">Small Budget</span>
                </span>
              </h1>
              <ul className="mt-7 max-w-[56ch] space-y-4">
                {STARTUP_REASONS.map((r) => (
                  <li key={r.title} className="flex gap-3">
                    <Check className="mt-1 h-5 w-5 shrink-0 text-[#b07f00] dark:text-[#fdb905]" aria-hidden="true" />
                    <p className="text-[16px] leading-relaxed text-slate">
                      <strong className="block text-[18px] font-semibold text-ink">{r.title}</strong>
                      {r.text}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="btn-row mt-8 flex flex-wrap gap-4">
                <Link href="#plans" className="btn-honey">
                  See Startup Plans
                  <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link href="#build" className="btn-light">
                  Build Your Own
                </Link>
              </div>
              <p className="mt-5 text-[15px] text-slate">
                Only need a website? From <span className="font-semibold text-ink">{rupees(WEBSITE_FROM.monthly)} a month</span> or{" "}
                <span className="font-semibold text-ink">{rupees(WEBSITE_FROM.yearly)} a year</span>, plus GST.
              </p>
            </div>

            <ol aria-label="The three startup stages" className="grid grid-cols-3 items-end gap-2 border-b border-ink/15 sm:gap-3">
              {STARTUP_COMBOS.map((c, i) => (
                <li
                  key={c.id}
                  className={`flex flex-col rounded-t-2xl bg-gradient-to-b from-[#ffd04a] to-[#f4aa00] p-3 text-[#12141c] sm:p-5 ${STEP_HEIGHTS[i]}`}
                >
                  <span className="text-[13px] font-semibold text-[#12141c]/70">{c.stage}</span>
                  <span className="mt-1 text-[16px] font-bold leading-tight sm:text-[20px]">{c.name}</span>
                  <PlanLogos ids={c.services} />
                  <span className="mt-auto text-[12px] leading-tight sm:text-[13px]">
                    <span className="block text-[15px] font-bold sm:text-[20px]">{rupees(comboTotal(c.services).monthly)}</span>a month
                    {comboTotal(c.services).once > 0 && " + setup"}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <StartupCombos />
      <StartupBuilder />

      <section aria-labelledby="checks-heading" className="bg-[#12141c] py-12 text-white lg:py-16">
        <div className={WRAP}>
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <h2
                id="checks-heading"
                className="max-w-[18ch] text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-white sm:text-[32px] lg:text-[36px]"
              >
                <GradientTitle on="dark">How People Decide to Trust a New Brand</GradientTitle>
              </h2>
              <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-white/70">
                Nobody knows your name yet, so customers check a few things first. Our plans cover these checks one by one.
              </p>
              <p className="mt-8 text-[64px] font-bold leading-none tracking-[-0.04em] text-[#fdb905] lg:text-[84px]">94%</p>
              <p className="mt-3 max-w-[36ch] text-[17px] leading-relaxed">
                of online shoppers in India read reviews before they buy, always or sometimes.
              </p>
              <p className="mt-2 text-[14px] text-white/60">Source: Ipsos India survey, December 2024</p>
            </div>
            <div>
              <ol className="divide-y divide-white/15 border-y border-white/15">
                {CUSTOMER_CHECKS.map((c) => (
                  <li key={c.question} className="flex gap-4 py-5 sm:gap-5">
                    {c.service === "ads" ? (
                      // the first look is on social media: both logos, stacked in the width of one icon
                      <span className="flex w-11 shrink-0 flex-col items-center gap-1.5">
                        {[
                          { name: "Instagram", Icon: SiInstagram, color: "#e4405f" },
                          { name: "Facebook", Icon: SiFacebook, color: "#0866ff" },
                        ].map(({ name, Icon, color }) => (
                          <span key={name} title={name} className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white">
                            <Icon className="h-[18px] w-[18px]" style={{ color }} aria-hidden="true" />
                          </span>
                        ))}
                      </span>
                    ) : (
                      <ServiceIcon id={c.service} />
                    )}
                    <div className="grid flex-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                      <div>
                        <h3 className="text-[19px] font-semibold text-white">&ldquo;{c.question}&rdquo;</h3>
                        <p className="mt-1 text-[15px] leading-relaxed text-white/65">{c.does}</p>
                      </div>
                      <p className="text-[15px] leading-relaxed">
                        <span className="block text-[14px] text-[#fdb905]">What you need</span>
                        {c.need}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-[16px] leading-relaxed text-white/80">
                Short on budget? Fix the second and third first. The Launch plan covers both.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="terms-heading" className="bg-comb/50 py-10 lg:py-12">
        <div className={WRAP}>
          <SectionIntro id="terms-heading" eyebrow="Before You Pay" title="No Hidden Conditions" />
          <div className="mt-8 grid items-center gap-10 lg:mt-10 lg:grid-cols-[440px_1fr] lg:gap-14">
            <Image
              src="/assets/startup/startup-clear-terms.webp"
              alt="Startup founder and a BuzingBee team member going through a clear plan together"
              width={1182}
              height={1330}
              sizes="(min-width: 1024px) 440px, 100vw"
              className="mx-auto h-auto w-full max-w-[440px] rounded-[28px]"
            />
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {STARTUP_TERMS.map((t) => (
                <div key={t.title}>
                  <dt className="flex items-center gap-2.5 text-[18px] font-semibold text-ink">
                    <Check className="h-5 w-5 shrink-0 text-[#b07f00] dark:text-[#fdb905]" aria-hidden="true" />
                    {t.title}
                  </dt>
                  <dd className="mt-2 pl-[30px] text-[16px] leading-relaxed text-slate">{t.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-8 text-center text-[15px] text-slate">
            Full details are in our{" "}
            <Link
              href="/terms-and-conditions"
              className="font-semibold text-ink underline decoration-[#fdb905] decoration-2 underline-offset-4"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/refund-policy" className="font-semibold text-ink underline decoration-[#fdb905] decoration-2 underline-offset-4">
              Refund Policy
            </Link>
            . Need something bigger?{" "}
            <Link href="/pricing" className="font-semibold text-ink underline decoration-[#fdb905] decoration-2 underline-offset-4">
              See all plans
            </Link>
            .
          </p>
        </div>
      </section>

      <section aria-labelledby="timeline-heading" className="bg-paper py-10 lg:py-12">
        <div className={WRAP}>
          <SectionIntro
            id="timeline-heading"
            eyebrow="First 90 Days"
            title="What Happens Next"
            lead="A typical plan for the first three months. Exact dates depend on your services and how quickly we get your content."
          />
          <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4">
            {STARTUP_TIMELINE.map((s, i) => (
              <li key={s.when} className="flex flex-col">
                {/* the honey line runs from one step to the next; it stops at the last one */}
                <p className="relative mb-4">
                  {i < STARTUP_TIMELINE.length - 1 && (
                    <span
                      className="absolute left-0 top-1/2 hidden h-[3px] w-[calc(100%+24px)] -translate-y-1/2 bg-[#fdb905] lg:block"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative inline-block rounded-full bg-[#fdb905] px-4 py-1.5 text-[14px] font-bold text-[#12141c]">
                    {s.when}
                  </span>
                </p>
                <div className="group flex-1 rounded-[24px] border border-ink/10 bg-surface p-3">
                  <div className="overflow-hidden rounded-[16px]">
                    <Image
                      src={s.image}
                      alt={s.imageAlt}
                      width={1536}
                      height={1024}
                      sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                      className="aspect-[3/2] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
                    />
                  </div>
                  <div className="px-2 pb-3 pt-5">
                    <h3 className="text-[19px] font-semibold text-ink">{s.title}</h3>
                    <p className="mt-2 text-[16px] leading-relaxed text-slate">{s.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <HomeFAQ faqs={STARTUP_FAQS} />
      <FinalCTA />
    </>
  );
}

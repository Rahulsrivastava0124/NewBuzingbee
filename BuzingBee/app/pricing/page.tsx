"use client";

import TabPill from "@/components/TabPill";
import { useState } from "react";
import Link from "next/link";
import { PlanName } from "@/components/GradientTitle";
import GrowthPackage from "@/components/GrowthPackage";
import PlanCompare from "@/components/PlanCompare";
import PlanDetails from "@/components/PlanDetails";
import PlanGain from "@/components/PlanGain";
import PlanSwiper from "@/components/PlanSwiper";
import PricingCard from "@/components/PricingCard";
import SectionHeading from "@/components/SectionHeading";
import { Reveal } from "@/components/home/shared";
import { pricingPlans, servicePlansByCategory } from "@/lib/data";

type PricingPlan = (typeof pricingPlans)[number];

// the biggest saving of a year paid at once over 12 monthly payments
const MAX_YEARLY_SAVING = Math.floor(Math.max(...pricingPlans.map((p) => 100 - (p.yearlyPrice / (p.monthlyPrice * 12)) * 100)));

export default function PricingPage() {
  const [isYearly, setIsYearly] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);
  const [pricingMode, setPricingMode] = useState<"subscription" | "project">(
    "subscription",
  );
  const [activeServicePlanTab, setActiveServicePlanTab] = useState(
    servicePlansByCategory[0].id,
  );

  const activeServicePlanCategory = servicePlansByCategory.find(
    (cat) => cat.id === activeServicePlanTab,
  );

  return (
    <>
      {/* Hero */}
      <section className="pt-32 md:pt-40 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute top-20 left-0 w-72 h-72 bg-accent/10 rounded-full blur-[120px]" />
        <div className="container-max relative z-10">
          <h1 className="heading-page">
            Pricing <span className="text-gradient">Plans</span>
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Website plans, billed monthly or yearly, and plans for marketing, ads,
            AI and app development, all in one place.
          </p>

          {/* Pricing mode and billing period, at the two ends of the row; stacked on phones */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 md:justify-between">
            <div role="group" aria-label="Type of plan" className="tab-track">
              <TabPill
                track="plan-type"
                aria-pressed={pricingMode === "subscription"}
                onClick={() => setPricingMode("subscription")}
              >
                Website Plans
              </TabPill>
              <TabPill
                track="plan-type"
                aria-pressed={pricingMode === "project"}
                onClick={() => setPricingMode("project")}
              >
                Service Plans
              </TabPill>
            </div>
            {/* only for subscription mode */}
            {pricingMode === "subscription" && (
              <div role="group" aria-label="Billing period" className="tab-track">
                {[false, true].map((yearly) => (
                  <TabPill
                    track="billing"
                    key={String(yearly)}
                    aria-pressed={isYearly === yearly}
                    onClick={() => setIsYearly(yearly)}
                  >
                    {yearly ? `Yearly (Save up to ${MAX_YEARLY_SAVING}%)` : "Monthly"}
                  </TabPill>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* All Pricing Plans (single section) */}
      <section className="section-padding overflow-x-clip pt-4 md:pt-6 bg-bgSection/40">
        <div className="container-max">
          <SectionHeading
            title="All Pricing Plans"
            subtitle={
              pricingMode === "subscription"
                ? "Compare our website plans, billed monthly or yearly."
                : "Choose a service. Marketing, ads and local plans are monthly; app and AI plans are one-time."
            }
          />

          {pricingMode === "subscription" ? (
            <Reveal>
            <PlanSwiper>
              {pricingPlans.map((plan) => (
                <PricingCard
                  key={plan.id}
                  id={plan.id}
                  name={plan.name}
                  price={isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                  currency={plan.currency}
                  period={isYearly ? "year" : "month"}
                  description={plan.description}
                  features={plan.features}
                  featured={plan.featured}
                  onReadMore={() => setSelectedPlan(plan)}
                />
              ))}
            </PlanSwiper>
            </Reveal>
          ) : (
            <>
              <div className="tab-scroll mb-8">
                <div role="group" aria-label="Services" className="tab-track mx-auto">
                  {servicePlansByCategory.map((cat) => (
                    <TabPill
                      track="plan-services"
                      key={cat.id}
                      aria-pressed={activeServicePlanTab === cat.id}
                      onClick={(e) => {
                        setActiveServicePlanTab(cat.id);
                        e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
                      }}
                    >
                      {cat.label}
                    </TabPill>
                  ))}
                </div>
              </div>

              {activeServicePlanCategory && (
                <div key={activeServicePlanTab} className="tab-panel">
                  <PlanSwiper>
                  {activeServicePlanCategory.plans.map((plan, idx) => (
                    <div
                      key={plan.name}
                      className={`flex w-full flex-col rounded-2xl border px-4 py-6 sm:p-6 bg-card transition-all
                        ${
                          idx === 1
                            ? "border-accent/50 shadow-[0_0_24px_rgba(224,138,42,0.14)]"
                            : "border-border hover:border-accent/35"
                        }`}
                    >
                      {idx === 1 && (
                        <div className="mb-4 self-start rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-semibold px-3 py-1">
                          Most Popular
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <h3 className="text-xl font-bold text-textHeading font-heading">
                          <PlanName name={plan.name} />
                        </h3>
                        <PlanGain plan={plan.name} />
                      </div>
                      <p className="mt-3 text-3xl font-bold text-accent font-heading leading-none font-numeric">
                        {plan.price}
                        {plan.period ? (
                          <span className="text-sm font-medium text-textMuted ml-1">
                            {plan.period}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-3 text-sm text-textBody leading-relaxed min-h-[44px]">
                        {plan.description}
                      </p>

                      <ul className="mt-5 space-y-2.5 text-sm text-textBody">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2">
                            <span className="mt-1.5 h-2 w-2 rounded-full bg-accent shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-auto pt-6">
                      <Link
                        href={`/contact?service=${activeServicePlanCategory.id}&plan=${encodeURIComponent(plan.name)}`}
                        className={`w-full ${
                          idx === 1 ? "btn-honey" : "btn-light"
                        }`}
                      >
                        Enquire Now
                      </Link>
                      </div>
                    </div>
                  ))}
                  </PlanSwiper>
                  <PlanCompare category={activeServicePlanCategory} />
                  {activeServicePlanCategory.note && (
                    <p className="mt-6 text-sm leading-relaxed text-textMuted">{activeServicePlanCategory.note}</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <GrowthPackage />

      {selectedPlan && (
        <PlanDetails
          name={selectedPlan.name}
          description={selectedPlan.description}
          features={selectedPlan.features}
          price={isYearly ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice}
          period={isYearly ? "year" : "month"}
          href={`/contact?plan=${selectedPlan.id}`}
          onClose={() => setSelectedPlan(null)}
        />
      )}
    </>
  );
}

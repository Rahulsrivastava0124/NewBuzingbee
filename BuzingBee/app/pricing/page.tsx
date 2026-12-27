"use client";

import { useState } from "react";
import Link from "next/link";
import PlanDetails from "@/components/PlanDetails";
import PricingCard from "@/components/PricingCard";
import SectionHeading from "@/components/SectionHeading";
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
            Pricing <span className="rounded-lg bg-honey/30 px-2 [box-decoration-break:clone]">Plans</span>
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Explore all pricing in one place — subscription plans with
            monthly/yearly billing or project-based plans by service category.
          </p>

          {/* Pricing mode and billing period, at the two ends of the row; stacked on phones */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 md:justify-between">
            <div className="inline-flex rounded-full border border-border bg-card p-1.5">
              <button
                onClick={() => setPricingMode("subscription")}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  pricingMode === "subscription"
                    ? "bg-accent text-textHeading"
                    : "text-textMuted hover:text-textHeading"
                }`}
              >
                Subscription Plans
              </button>
              <button
                onClick={() => setPricingMode("project")}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  pricingMode === "project"
                    ? "bg-accent text-textHeading"
                    : "text-textMuted hover:text-textHeading"
                }`}
              >
                Project Based Plans
              </button>
            </div>
            {/* only for subscription mode */}
            {pricingMode === "subscription" && (
              <div role="group" aria-label="Billing period" className="inline-flex rounded-full border border-border bg-card p-1.5">
                {[false, true].map((yearly) => (
                  <button
                    key={String(yearly)}
                    type="button"
                    aria-pressed={isYearly === yearly}
                    onClick={() => setIsYearly(yearly)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      isYearly === yearly ? "bg-accent text-[#12141c]" : "text-textMuted hover:text-textHeading"
                    }`}
                  >
                    {yearly ? `Yearly (Save up to ${MAX_YEARLY_SAVING}%)` : "Monthly"}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* All Pricing Plans (single section) */}
      <section className="section-padding pt-4 md:pt-6 bg-bgSection/40">
        <div className="container-max">
          <SectionHeading
            title="All Pricing Plans"
            subtitle={
              pricingMode === "subscription"
                ? "Compare monthly/yearly subscription plans for ongoing support."
                : "Choose project-based plans by service category."
            }
          />

          {pricingMode === "subscription" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-start">
              {pricingPlans.map((plan, i) => (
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
                  index={i}
                  onReadMore={() => setSelectedPlan(plan)}
                />
              ))}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap justify-center gap-3 mb-8">
                {servicePlansByCategory.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveServicePlanTab(cat.id)}
                    className={`px-5 py-2 rounded-full text-sm md:text-base font-semibold border transition-all
                      ${
                        activeServicePlanTab === cat.id
                          ? "bg-accent text-textHeading border-accent"
                          : "bg-card text-textHeading border-border hover:border-accent/40 hover:text-accent"
                      }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {activeServicePlanCategory && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                  {activeServicePlanCategory.plans.map((plan, idx) => (
                    <div
                      key={plan.name}
                      className={`rounded-2xl border p-6 md:p-7 bg-card transition-all
                        ${
                          idx === 1
                            ? "border-accent/50 shadow-[0_0_24px_rgba(224,138,42,0.14)]"
                            : "border-border hover:border-accent/35"
                        }`}
                    >
                      {idx === 1 && (
                        <div className="inline-flex mb-4 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-semibold px-3 py-1">
                          Most Popular
                        </div>
                      )}

                      <h3 className="text-xl font-bold text-textHeading font-heading">
                        {plan.name}
                      </h3>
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

                      <Link
                        href={`/contact?service=${activeServicePlanCategory.id}&plan=${encodeURIComponent(plan.name)}`}
                        className={`mt-6 w-full ${
                          idx === 1 ? "btn-honey" : "btn-light"
                        }`}
                      >
                        Enquire Now
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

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

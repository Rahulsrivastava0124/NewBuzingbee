"use client";

import Link from "next/link";
import FeatureItem from "./FeatureItem";
import PlanGain from "./PlanGain";

interface PricingCardProps {
  id: string;
  name: string;
  price: number;
  currency: string;
  period: string;
  description: string;
  features: string[];
  featured: boolean;
  onReadMore: () => void;
}

export default function PricingCard({
  id,
  name,
  price,
  currency,
  period,
  description,
  features,
  featured,
  onReadMore,
}: PricingCardProps) {
  const visibleFeatures = features.slice(0, 7);
  const remainingCount = Math.max(features.length - visibleFeatures.length, 0);
  const href = id === "basic"
    ? "/contact?plan=basic"
    : `/contact?plan=${id}&intent=enquiry`;

  return (
    <div
      className={`relative w-full bg-card rounded-[14px] px-4 py-6 sm:p-6 flex flex-col
                  transition-all duration-300
                  ${
                    featured
                      ? "border-2 border-accent glow-amber scale-[1.02]"
                      : "border border-border hover:border-borderHover"
                  }`}
    >
      {featured && (
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-bgPrimary
                        px-4 py-1 rounded-full text-sm font-bold whitespace-nowrap"
        >
          Most Popular
        </div>
      )}

      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="text-xl font-bold text-textHeading font-heading">
            {name}
          </h3>
          <PlanGain plan={name} />
        </div>
        <p className="text-textMuted text-sm mt-1">{description}</p>
      </div>

      <div className="mb-6">
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-textMuted mb-2">
          Starts At
        </div>
        <span className="text-4xl md:text-5xl font-bold text-textHeading font-heading font-numeric">
          {currency}
          {price.toLocaleString("en-IN")}
        </span>
        <span className="text-textMuted text-sm font-numeric">
          /{period}
        </span>
      </div>

      <ul className="space-y-3 flex-1 mb-8">
        {visibleFeatures.map((feature) => (
          <FeatureItem key={feature} text={feature} />
        ))}
      </ul>

      {remainingCount > 0 && (
        <button
          type="button"
          onClick={onReadMore}
          className="mb-6 self-start text-sm font-semibold text-accent hover:text-accentHover transition-colors"
        >
          Read more ({remainingCount} more)
        </button>
      )}

      <Link
        href={href}
        className={`w-full ${
                      featured ? "btn-honey" : "btn-light"
                    }`}
      >
        Enquire Now
      </Link>
    </div>
  );
}

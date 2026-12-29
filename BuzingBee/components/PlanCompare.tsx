import { Check, Minus } from "lucide-react";
import { PlanName } from "@/components/GradientTitle";
import { PLAN_COMPARE } from "@/lib/planCompare";
import type { servicePlansByCategory } from "@/lib/data";

/** Every feature of a service's plans side by side. The table scrolls sideways on phones, with the feature names in place. */
export default function PlanCompare({ category }: { category: (typeof servicePlansByCategory)[number] }) {
  const rows = PLAN_COMPARE[category.id];
  if (!rows) return null;
  return (
    <div className="mt-12">
      <h3 id="compare-plans" className="heading-sub">Compare {category.label} Plans</h3>
      <div role="region" aria-labelledby="compare-plans" tabIndex={0} className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[640px] table-fixed border-collapse text-center text-sm text-textBody">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-[150px] bg-card px-4 py-4 text-left font-semibold text-textMuted sm:w-[30%] sm:px-5">
                What you get
              </th>
              {category.plans.map((plan, i) => (
                <th key={plan.name} scope="col" className={`px-3 py-4 align-top ${i === 1 ? "bg-[#12141c] text-white" : ""}`}>
                  <span className={`block text-base font-bold ${i === 1 ? "text-white" : "text-textHeading"}`}><PlanName name={plan.name} on={i === 1 ? "dark" : undefined} /></span>
                  <span className="mt-0.5 block font-medium font-numeric">
                    {plan.price} {plan.period}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([feature, ...cells]) => (
              <tr key={feature} className="border-t border-border">
                <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 text-left font-semibold text-textHeading sm:px-5">
                  {feature}
                </th>
                {cells.map((cell, i) => (
                  <td key={i} className={`px-3 py-3 ${i === 1 ? "bg-accent/15" : ""}`}>
                    {typeof cell === "string" ? (
                      cell
                    ) : cell ? (
                      <Check role="img" aria-label="Included" className="mx-auto h-5 w-5 text-[#b07f00] dark:text-accent" />
                    ) : (
                      <Minus role="img" aria-label="Not included" className="mx-auto h-4 w-4 text-textMuted" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { TrendingUp } from "lucide-react";

/* The main thing a plan gives more of than the plan before it. The amounts repeat the features in lib/data.ts, so
   change them together; the difference is worked out from them. Only what we deliver, never results such as growth
   or leads. Plans with custom amounts have no entry. */
const GAINS: Record<string, [than: string, what: string, before: number, now: number]> = {
  "Standard Plan": ["Basic Plan", "pages", 8, 20],
  "Premium Plan": ["Standard Plan", "pages", 20, 40],
  Growth: ["Starter", "keywords", 10, 25],
  Business: ["MVP", "screens", 10, 20],
  "Bee Growth": ["Bee Launch", "image ads", 4, 8],
  "Bee Scale": ["Bee Growth", "image ads", 8, 20],
  "Bee Automate": ["Bee Assist", "channel", 1, 2],
  "Bee Reach": ["Bee Local", "keywords", 25, 60],
};

/** Small badge beside a plan's name: "+4 more image ads". `dark` is for a card that stays dark in both themes. */
export default function PlanGain({ plan, dark = false }: { plan: string; dark?: boolean }) {
  const gain = GAINS[plan];
  if (!gain) return null;
  const [than, what, before, now] = gain;
  return (
    <span
      title={`Compared with ${than}`}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        dark ? "bg-accent/15 text-accent" : "bg-accent/20 text-ink"
      }`}
    >
      <TrendingUp className={`h-3.5 w-3.5 ${dark ? "" : "text-[#b07f00] dark:text-accent"}`} aria-hidden="true" />
      +{now - before} more {what}
      <span className="sr-only"> compared with {than}</span>
    </span>
  );
}

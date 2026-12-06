import { Eye, Target } from "lucide-react";

// shared with the homepage Mission section, so both pages say the same thing
export const MISSION =
  "Help businesses grow with clear strategy, fast execution, and measurable digital systems that actually compound over time.";
export const VISION =
  "Become the go-to AI-first growth partner for brands that want smarter marketing, stronger products, and scalable operations.";

const cards = [
  {
    title: "Our Mission",
    icon: Target,
    description: MISSION,
  },
  {
    title: "Our Vision",
    icon: Eye,
    description: VISION,
  },
];

export default function MissionVision() {
  return (
    <section className="section-padding bg-bgSection">
      <div className="container-max grid gap-6 md:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-[28px] border border-border bg-card p-8 md:p-10 shadow-[0_20px_50px_rgba(31,27,18,0.04)]"
            >
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <Icon className="w-7 h-7" />
              </div>
              <h2 className="heading-section mt-6">
                {card.title}
              </h2>
              <p className="mt-4 text-textBody leading-relaxed">
                {card.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

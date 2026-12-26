import Image from "next/image";
import { Eye, Target } from "lucide-react";

// shared with the homepage Mission section, so both pages say the same thing
export const MISSION =
  "Help businesses grow with a clear plan, quick work and marketing whose results you can measure.";
export const VISION =
  "Be the agency growing brands call first for marketing, websites and automation that bring real results.";

const cards = [
  {
    title: "Our Mission",
    icon: Target,
    description: MISSION,
    image: "/assets/about/mission.webp",
    imageAlt: "Shop owner looking at a growth target with a clear plan and steps to reach it",
  },
  {
    title: "Our Vision",
    icon: Eye,
    description: VISION,
    image: "/assets/about/vision.webp",
    imageAlt: "Two team members looking ahead at shops, clinics, schools and property projects across a town",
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
              className="overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_20px_50px_rgba(31,27,18,0.04)]"
            >
              <Image
                src={card.image}
                alt={card.imageAlt}
                width={1448}
                height={1086}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="img-fade-b aspect-[4/3] w-full object-cover"
              />
              <div className="p-8 md:p-10">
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
            </div>
          );
        })}
      </div>
    </section>
  );
}

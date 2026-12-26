import Image from "next/image";
import SectionHeading from "@/components/SectionHeading";

export default function OurStory() {
  return (
    <section className="section-padding">
      <div className="container-max grid gap-10 lg:grid-cols-[0.95fr_1.05fr] items-center">
        <div className="relative">
          <div className="img-fade relative overflow-hidden rounded-[28px] border border-border bg-card aspect-[4/4.5]">
            <Image
              src="/assets/about/our-story.webp"
              alt="Two friends planning BuzingBee on a park bench, the idea that grew into a digital marketing team"
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="absolute -bottom-6 right-4 sm:right-6 rounded-2xl border border-border bg-card px-5 py-4 shadow-xl">
            <div className="text-xl font-bold text-textHeading font-heading">
              One partner
            </div>
            <div className="text-sm text-textMuted mt-1">
              Strategy, design, tech, growth
            </div>
          </div>
        </div>

        <div>
          <SectionHeading
            align="left"
            title="Our Story"
            subtitle="Built to replace fragmented agency workflows with one smart, accountable team."
          />
          <div className="space-y-5 text-textBody leading-relaxed">
            <p>
              BuzingBee started with a simple belief: growing businesses
              should not have to manage separate vendors for marketing, design,
              development, and automation just to get real momentum.
            </p>
            <p>
              So we put all of that in one small team that can go from idea to
              launch quickly, with the plan, the work and the reporting handled
              by the same people.
            </p>
            <p>
              Today, we help clients launch modern websites, run performance
              campaigns, improve SEO, and set up AI automation that saves
              time and increase conversion.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

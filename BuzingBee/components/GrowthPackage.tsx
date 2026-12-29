import Link from "next/link";
import GradientTitle from "@/components/GradientTitle";
import { ArrowUpRight, ChartColumn, MapPin, MessageCircleMore, PanelsTopLeft, Search, Workflow } from "lucide-react";
import { Reveal } from "@/components/home/shared";

const INCLUDED = [
  { icon: PanelsTopLeft, title: "WordPress or Shopify", text: "Website development" },
  { icon: ChartColumn, title: "Meta & Google Ads", text: "Ad campaign management" },
  { icon: MessageCircleMore, title: "Social Media", text: "Marketing and management" },
  { icon: Workflow, title: "AI & Automation", text: "Smart business workflows" },
  { icon: Search, title: "SEO, GEO & AEO", text: "Search and AI visibility" },
  { icon: MapPin, title: "Google Business Profile", text: "Setup and optimization" },
];

/** The all-in-one package on /pricing: every service for one price. */
export default function GrowthPackage() {
  return (
    <section aria-labelledby="growth-package" className="px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <Reveal className="container-max">
        <div className="grid gap-8 rounded-[28px] border border-border bg-card p-5 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <h2 id="growth-package" className="heading-section"><GradientTitle>Complete Digital Marketing & Branding</GradientTitle></h2>
            <p className="mt-4 text-lg font-semibold text-textHeading">From Zero to Growth Path</p>
            <p className="mt-2 max-w-md text-textBody">Build your digital presence and grow it with one team handling everything.</p>
            <p className="mt-6 text-sm font-semibold text-textMuted">Complete Growth Package</p>
            <p className="mt-1 text-5xl font-bold text-textHeading font-heading font-numeric">₹79,999</p>
            <Link href="/contact?service=complete-growth&plan=Complete%20Growth%20Package" className="btn-honey mt-6">
              Enquire Now
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <p className="mt-5 text-sm leading-relaxed text-textMuted">
              Terms and conditions apply. The Meta and Google ad budget is separate and paid by you. GST is extra.
            </p>
          </div>
          <div className="rounded-[20px] bg-[#12141c] p-4 text-white sm:p-6">
            <h3 className="text-lg font-semibold text-accent">What&apos;s included</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {INCLUDED.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-[#12141c]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold leading-snug">{title}</span>
                    <span className="mt-0.5 block text-sm text-white/70">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

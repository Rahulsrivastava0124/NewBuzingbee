import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOME_PROJECTS } from "@/lib/home";

// Shows the same named client projects as the homepage. The entries in lib/data.ts
// portfolioItems are samples, so they stay off the page.
export default function PortfolioPage() {
  return (
    <>
      {/* Hero */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute bottom-0 left-20 w-72 h-72 bg-accent/10 rounded-full blur-[120px]" />
        <div className="container-max relative z-10">
          <h1 className="heading-page">
            Website &amp; Marketing <span className="rounded-lg bg-honey/30 px-2 [box-decoration-break:clone]">Portfolio</span>
          </h1>
          <p className="mt-4 text-textBody max-w-2xl mx-auto text-base md:text-lg leading-relaxed">
            Websites, ad campaigns, SEO and social media work for businesses in different industries.
          </p>
        </div>
      </section>

      {/* Projects */}
      <section className="section-padding pt-4">
        <div className="container-max">
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {HOME_PROJECTS.map((p) => (
              <li key={p.name} className="rounded-[14px] border border-border bg-card p-6">
                <h2 className="font-heading text-lg font-bold text-textHeading">{p.name}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-textBody">{p.desc}</p>
              </li>
            ))}
          </ul>
          <div className="mt-12 text-center">
            <Link href="/case-studies" className="btn-honey">
              View case studies <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import { HOME_PROJECTS } from "@/lib/home";
import { publicImage } from "@/lib/publicImage";

// Shows the same named client projects as the homepage. The entries in lib/data.ts
// portfolioItems are samples, so they stay off the page.
export default function PortfolioPage() {
  return (
    <>
      {/* Hero */}
      <section className="pt-32 md:pt-40 pb-8 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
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
            {HOME_PROJECTS.map((p) => {
              const image = publicImage(p.image);
              return (
                <li key={p.name} className="overflow-hidden rounded-[14px] border border-border bg-card">
                  <div className="relative aspect-[4/3] bg-bgSection">
                    {image ? (
                      <Image
                        src={image}
                        alt={p.imageAlt}
                        fill
                        sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"
                        className="object-cover object-top"
                      />
                    ) : (
                      <div aria-hidden="true" className="flex h-full items-center justify-center bg-gradient-to-br from-accent/20 to-transparent">
                        <Briefcase className="h-10 w-10 text-ink/30" strokeWidth={1.75} />
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <h2 className="font-heading text-lg font-bold text-textHeading">{p.name}</h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-textBody">{p.desc}</p>
                  </div>
                </li>
              );
            })}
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

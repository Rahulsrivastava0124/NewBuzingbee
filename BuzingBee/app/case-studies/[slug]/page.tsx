import GradientTitle from "@/components/GradientTitle";
import type { Metadata } from "next";
import { ArrowLeft, Building2, Tag, TrendingUp } from "lucide-react";
import Link from "next/link";
import AuditButton from "@/components/AuditButton";
import CmsImage from "@/components/CmsImage";
import { notFound } from "next/navigation";
import { fetchCaseStudyBySlug, fetchCaseStudyCards } from "@/lib/caseStudy";
import type { CaseStudyCardItem } from "@/lib/caseStudy";
import { SITE_CONFIG } from "@/lib/constants";
import Breadcrumbs from "@/components/Breadcrumbs";
import { breadcrumbList, canonicalForPath, cleanMeta, jsonLd, readableDate, resolveCmsCanonical } from "@/lib/seo";

const toTitleFromSlug = (slug = "") =>
  slug
    .split("-")
    .filter(Boolean)
    .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const sanitizeHtml = (html = "") =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+=("[^"]*"|'[^']*')/gi, "")
    .replace(/javascript:/gi, "");

// Each case study is built on its first visit, then kept and refreshed every 5 minutes
export const revalidate = 300;
export const generateStaticParams = () => [];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cs = await fetchCaseStudyBySlug(slug);
  if (!cs) notFound();

  const title = cleanMeta(cs?.seoTitle || cs?.title || toTitleFromSlug(slug), 70);
  const description = cleanMeta(
    cs?.seoDescription || cs?.summary ||
      `Explore how BuzingBee helped ${cs?.client || "a client"} achieve measurable growth — ${cs?.title || toTitleFromSlug(slug)}.`,
    160,
  );
  const image = cs?.image || "/og-image.png";
  const canonicalPath = `/case-studies/${slug}`;
  const canonicalUrl = resolveCmsCanonical(cs?.canonicalUrl, canonicalPath);

  return {
    // a CMS SEO title that already names the brand skips the " | BuzingBee" suffix, so the brand shows once
    title: title.toLowerCase().includes(SITE_CONFIG.name.toLowerCase())
      ? { absolute: title }
      : title,
    description,
    keywords: cs?.seoKeywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      type: "article",
      url: canonicalUrl,
      images: [{ url: image }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function CaseStudyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [cs, allCards] = await Promise.all([
    fetchCaseStudyBySlug(slug),
    fetchCaseStudyCards().catch(
      (): CaseStudyCardItem[] => [] as CaseStudyCardItem[],
    ),
  ]);
  if (!cs) notFound();

  const title = cs?.title || toTitleFromSlug(slug);
  const image = cs?.image || "";
  const related = allCards.filter((c) => c.slug !== slug).slice(0, 3);

  const articleUrl = canonicalForPath(`/case-studies/${slug}`);
  const { publishedIso, modifiedIso } = cs;
  const published = readableDate(publishedIso);
  const updated = modifiedIso && readableDate(modifiedIso) !== published ? readableDate(modifiedIso) : "";
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Case Studies", path: "/case-studies" },
    { name: title, path: `/case-studies/${slug}` },
  ];
  const articleSchema = {
    "@type": "Article",
    "@id": articleUrl,
    headline: title,
    description: cs?.summary || "",
    image: image ? [image] : [`${SITE_CONFIG.url}/og-image.png`],
    datePublished: publishedIso,
    dateModified: modifiedIso,
    url: articleUrl,
    inLanguage: "en",
    author: {
      "@type": "Organization",
      "@id": `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_CONFIG.url}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@graph": [articleSchema, breadcrumbList(crumbs)],
          }),
        }}
      />

      <section className="pt-32 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="container-max">
          <div className="mx-auto max-w-4xl">
            {/* Back */}
            <div className="mb-8">
              <Link
                href="/case-studies"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-bgSection px-4 py-2 text-sm font-medium text-textBody transition-all hover:border-accent/40 hover:text-accent"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Case Studies
              </Link>
            </div>

            {/* Header */}
            <header className="mb-10">
              <Breadcrumbs crumbs={crumbs} />
              <div className="flex flex-wrap gap-3 mb-4">
                {cs?.category && (
                  <span className="bg-accent text-bgPrimary text-xs font-bold px-3 py-1 rounded-full">
                    {cs.category}
                  </span>
                )}
                {cs?.industry && (
                  <span className="flex items-center gap-1 bg-bgSection border border-border text-textMuted text-xs font-medium px-3 py-1 rounded-full">
                    <Tag className="w-3 h-3" />
                    {cs.industry}
                  </span>
                )}
              </div>

              <h1 className="heading-page mb-4">
                <GradientTitle>{title}</GradientTitle>
              </h1>

              {cs?.client && (
                <div className="flex items-center gap-2 text-textMuted text-sm">
                  <Building2 className="w-4 h-4" />
                  <span>
                    Client:{" "}
                    <strong className="text-textBody">{cs.client}</strong>
                  </span>
                </div>
              )}

              {published && (
                <p className="mt-2 text-sm text-textMuted">
                  Published <time dateTime={publishedIso}>{published}</time>
                  {updated && (
                    <>
                      {" "}• Updated <time dateTime={modifiedIso}>{updated}</time>
                    </>
                  )}
                </p>
              )}

              {cs?.summary && (
                <p className="mt-4 text-textBody text-base md:text-lg leading-relaxed">
                  {cs.summary}
                </p>
              )}
            </header>

            {/* Hero Image */}
            {image && (
              <div className="relative aspect-video rounded-2xl overflow-hidden mb-10 border border-border">
                <CmsImage src={image} alt={title} sizes="(min-width: 1024px) 896px, 100vw" priority className="object-cover" />
              </div>
            )}

            {/* Key Metrics */}
            {cs?.metrics && cs.metrics.length > 0 && (
              <div className="bg-bgSection border border-border rounded-2xl p-6 md:p-8 mb-10">
                <div className="flex items-center gap-2 mb-6">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  <h2 className="text-lg font-bold text-textHeading font-heading">
                    <GradientTitle>Key Results</GradientTitle>
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {cs.metrics.map((m, i) => (
                    <div
                      key={i}
                      className="bg-card border border-accent/20 rounded-xl p-4 text-center"
                    >
                      <div className="text-2xl md:text-3xl font-bold text-accent mb-1">
                        {m.value}
                      </div>
                      <div className="text-textMuted text-xs">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Challenge */}
            {cs?.challenge && (
              <div className="mb-10">
                <h2 className="heading-sub mb-4 pb-2 border-b border-border">
                  <GradientTitle>🎯 The Challenge</GradientTitle>
                </h2>
                <div
                  className="prose prose-invert prose-sm md:prose-base max-w-none
                    prose-headings:text-textHeading prose-headings:font-heading
                    prose-p:text-textBody prose-p:leading-relaxed
                    prose-strong:text-textHeading prose-a:text-accent
                    prose-blockquote:border-accent prose-blockquote:text-textMuted
                    prose-li:text-textBody prose-code:text-accent"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(cs.challenge),
                  }}
                />
              </div>
            )}

            {/* Solution */}
            {cs?.solution && (
              <div className="mb-10">
                <h2 className="heading-sub mb-4 pb-2 border-b border-border">
                  <GradientTitle>💡 Our Solution</GradientTitle>
                </h2>
                <div
                  className="prose prose-invert prose-sm md:prose-base max-w-none
                    prose-headings:text-textHeading prose-headings:font-heading
                    prose-p:text-textBody prose-p:leading-relaxed
                    prose-strong:text-textHeading prose-a:text-accent
                    prose-blockquote:border-accent prose-blockquote:text-textMuted
                    prose-li:text-textBody prose-code:text-accent"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(cs.solution),
                  }}
                />
              </div>
            )}

            {/* Results */}
            {cs?.results && (
              <div className="mb-10">
                <h2 className="heading-sub mb-4 pb-2 border-b border-border">
                  <GradientTitle>{"🚀 Results & Outcomes"}</GradientTitle>
                </h2>
                <div
                  className="prose prose-invert prose-sm md:prose-base max-w-none
                    prose-headings:text-textHeading prose-headings:font-heading
                    prose-p:text-textBody prose-p:leading-relaxed
                    prose-strong:text-textHeading prose-a:text-accent
                    prose-blockquote:border-accent prose-blockquote:text-textMuted
                    prose-li:text-textBody prose-code:text-accent"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(cs.results) }}
                />
              </div>
            )}

            {/* Tags */}
            {cs?.tags && cs.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-12">
                {cs.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-bgSection border border-border text-textMuted text-xs px-3 py-1 rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* CTA */}
            <div className="bg-accent/10 border border-accent/20 rounded-2xl p-8 text-center mb-16">
              <h3 className="text-2xl font-bold text-textHeading font-heading mb-3">
                Want Similar Results for Your Business?
              </h3>
              <p className="text-textMuted mb-6">
                Let&apos;s talk about how BuzingBee can help you grow.
              </p>
              <AuditButton className="btn-primary gap-2" />
            </div>

            {/* Related */}
            {related.length > 0 && (
              <div>
                <h2 className="heading-sub mb-6">
                  <GradientTitle>More Case Studies</GradientTitle>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {related.map((item) => (
                    <Link
                      key={item.id}
                      href={`/case-studies/${item.slug}`}
                      className="bg-card border border-border rounded-xl p-5 hover:border-accent/40 transition-all group"
                    >
                      {item.image && (
                        <div className="relative mb-3 h-32 overflow-hidden rounded-lg">
                          <CmsImage src={item.image} alt={item.title} sizes="300px" className="object-cover" />
                        </div>
                      )}
                      <span className="text-accent text-xs font-bold">
                        {item.category}
                      </span>
                      <h3 className="text-textHeading font-semibold text-sm mt-1 group-hover:text-accent transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                      {item.client && (
                        <p className="text-textMuted text-xs mt-1">
                          {item.client}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

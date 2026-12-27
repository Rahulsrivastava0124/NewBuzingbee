import GradientTitle from "@/components/GradientTitle";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import CmsImage from "@/components/CmsImage";
import { notFound } from "next/navigation";
import ArticleSidebar, { type ArticleHeading } from "@/components/ArticleSidebar";
import BlogCard from "@/components/BlogCard";
import BlogShareButtons from "@/components/BlogShareButtons";
import Breadcrumbs from "@/components/Breadcrumbs";
import { fetchBlogBySlug } from "@/lib/blog";
import { fetchBlogCards, type BlogCardItem } from "@/lib/blog";
import { SITE_CONFIG } from "@/lib/constants";
import { breadcrumbList, canonicalForPath, cleanMeta, jsonLd, readableDate, resolveCmsCanonical } from "@/lib/seo";

const toTitleFromSlug = (slug = "") =>
  slug
    .split("-")
    .filter(Boolean)
    .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const sanitizeBlogHtml = (html = "") =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+=("[^"]*"|'[^']*')/gi, "")
    .replace(/javascript:/gi, "")
    // the page template already renders the article title as the only <h1>
    .replace(/<h1(\s[^>]*)?>/gi, "<h2$1>")
    .replace(/<\/h1>/gi, "</h2>")
    // headings that only link to the homepage: keep the text, drop the link
    .replace(/<h([2-6])(?:\s[^>]*)?>[\s\S]*?<\/h\1>/gi, (heading) =>
      heading.replace(/<a\s[^>]*href=["']https?:\/\/(?:www\.)?buzingbee\.com\/?["'][^>]*>([\s\S]*?)<\/a>/gi, "$1"),
    );

const stripTags = (html = "") =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

// Gives every h2/h3 an id (keeping one the editor set) and lists them for the sidebar
const withHeadingIds = (html: string) => {
  const headings: ArticleHeading[] = [];
  const used = new Set<string>();
  const out = html.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi, (match, lvl, attrs = "", inner) => {
    const text = stripTags(inner);
    if (!text) return match;
    const existing = /\sid=["']([^"']+)["']/i.exec(attrs)?.[1];
    let id = existing || text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
    if (!existing) {
      const base = id;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    }
    used.add(id);
    headings.push({ id, text, level: Number(lvl) as 2 | 3 });
    return existing ? match : `<h${lvl} id="${id}"${attrs}>${inner}</h${lvl}>`;
  });
  return { html: out, headings };
};

// ~200 words a minute, at least 1
const readingMinutes = (html: string) =>
  Math.max(1, Math.round(stripTags(html).split(" ").filter(Boolean).length / 200));

// Each post is built on its first visit, then kept and refreshed every 5 minutes
export const revalidate = 300;
export const generateStaticParams = () => [];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchBlogBySlug(slug);
  if (!post) notFound();

  const title = cleanMeta(post?.seoTitle || post?.title || toTitleFromSlug(slug), 70);
  const description = cleanMeta(
    post?.seoDescription || post?.excerpt ||
      `Read the full article: ${post?.title || toTitleFromSlug(slug)} — digital marketing and AI insights by BuzingBee.`,
    160,
  );
  const image = post?.image || "/og-image.png";
  const canonicalPath = `/blog/${slug}`;
  const canonicalUrl = resolveCmsCanonical(post?.canonicalUrl, canonicalPath);

  return {
    // skip the " | BuzingBee" suffix: post titles are already long enough to get truncated
    title: { absolute: title },
    description,
    keywords: post?.seoKeywords,
    alternates: {
      canonical: canonicalUrl,
    },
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

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, blogCards] = await Promise.all([
    fetchBlogBySlug(slug),
    fetchBlogCards().catch((): BlogCardItem[] => []),
  ]);
  if (!post) notFound();
  const title = post?.title || (slug ? toTitleFromSlug(slug) : "Blog Detail");
  const image = post?.image || "";
  const category = post?.category || "Blog";
  const { publishedIso, modifiedIso } = post;
  const date = readableDate(publishedIso);
  // shown only when the post was really edited on a later day than it went out
  const updated = modifiedIso && readableDate(modifiedIso) !== date ? readableDate(modifiedIso) : "";
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    { name: title, path: `/blog/${slug}` },
  ];
  const { html: contentHtml, headings: allHeadings } = withHeadingIds(sanitizeBlogHtml(post?.content || ""));
  // posts often repeat their title as the first heading; the sidebar lists only the points
  const sameText = (a: string) => a.trim().toLowerCase() === title.trim().toLowerCase();
  const headings = allHeadings.filter((h) => !sameText(h.text));
  const minutes = readingMinutes(contentHtml || post?.excerpt || "");
  const articleUrl = canonicalForPath(`/blog/${slug}`);
  // the next 3 posts after this one (wrapping), so every post gets linked from others, not just the newest few
  const at = blogCards.findIndex((blog) => blog.slug === slug);
  const recommendedBlogs = [...blogCards.slice(at + 1), ...blogCards.slice(0, Math.max(at, 0))]
    .filter((blog) => blog.slug !== slug)
    .slice(0, 3);

  return (
    <section className="pt-32 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="container-max">
        {/* article + sticky reading sidebar (sidebar only from lg up) */}
        {/* article column is capped at a readable 48rem and the grid is centred, so the
            sidebar always sits right beside it with no gap */}
        <div className="mx-auto grid max-w-3xl gap-10 lg:max-w-none lg:grid-cols-[minmax(0,48rem)_340px] xl:grid-cols-[minmax(0,48rem)_380px] lg:justify-center xl:gap-14">
        <div className="min-w-0">
          <div className="mb-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-bgSection px-4 py-2 text-sm font-medium text-textBody transition-all duration-300 hover:border-accent/40 hover:text-accent"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Blog
              </Link>

              <BlogShareButtons title={title} url={articleUrl} />
            </div>

            <Breadcrumbs crumbs={crumbs} />

            <span className="inline-block bg-accent/10 text-accent text-xs font-bold px-3 py-1 rounded-full mb-4 border border-accent/20">
              {category}
            </span>
            <h1 className="heading-page">
              <GradientTitle>{title}</GradientTitle>
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-textMuted text-sm">
              <span>BuzingBee Team</span>
              {date && (
                <>
                  <span aria-hidden="true">•</span>
                  <time dateTime={publishedIso}>{date}</time>
                </>
              )}
              {updated && (
                <>
                  <span aria-hidden="true">•</span>
                  <span>
                    Updated <time dateTime={modifiedIso}>{updated}</time>
                  </span>
                </>
              )}
              <span aria-hidden="true">•</span>
              <span>{minutes} min read</span>
            </div>
          </div>

          <div className="w-full aspect-video bg-bgSection rounded-[14px] mb-10 relative overflow-hidden">
            {image ? (
              <CmsImage src={image} alt={title} sizes="(min-width: 832px) 768px, 100vw" priority className="object-cover" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-transparent" />
            {!image && (
              <div className="absolute inset-0 flex items-center justify-center text-accent/50">
                <span className="text-sm font-semibold">BuzingBee Blog</span>
              </div>
            )}
          </div>

          <article id="article-body" className="blog-content max-w-none">
            {contentHtml ? (
              <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
            ) : (
              <p className="text-textBody leading-relaxed">
                {post?.excerpt || "Content is not available for this blog yet."}
              </p>
            )}
          </article>

          {/* keyword-rich internal links: pass every post's authority to the pages that should rank */}
          <aside className="mt-12 rounded-[14px] border border-border bg-bgSection p-6 text-textBody leading-relaxed">
            <p className="font-semibold text-textHeading">Want results like this for your business?</p>
            <p className="mt-2">
              BuzingBee is a{" "}
              <Link href="/" className="font-medium text-accent underline underline-offset-2">digital marketing agency</Link>{" "}
              helping businesses across India grow with{" "}
              <Link href="/services/seo" className="font-medium text-accent underline underline-offset-2">SEO</Link>,{" "}
              <Link href="/services/social-media-marketing" className="font-medium text-accent underline underline-offset-2">social media marketing</Link>,{" "}
              <Link href="/services/performance-marketing" className="font-medium text-accent underline underline-offset-2">Google &amp; Meta ads</Link>,{" "}
              <Link href="/services/shopify-development" className="font-medium text-accent underline underline-offset-2">Shopify stores</Link> and{" "}
              <Link href="/services/ai-automation" className="font-medium text-accent underline underline-offset-2">AI automation</Link>.{" "}
              {slug.includes("dhanbad") ? (
                <>
                  Based in Dhanbad? See our{" "}
                  <Link href="/services/digital-marketing-agency-dhanbad" className="font-medium text-accent underline underline-offset-2">digital marketing agency in Dhanbad</Link> and{" "}
                  <Link href="/services/website-development-company-dhanbad" className="font-medium text-accent underline underline-offset-2">website development in Dhanbad</Link>.{" "}
                </>
              ) : null}
              See <Link href="/services" className="font-medium text-accent underline underline-offset-2">all our services</Link> or{" "}
              <Link href="/contact" className="font-medium text-accent underline underline-offset-2">talk to our team</Link>.
            </p>
          </aside>

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLd({
                "@context": "https://schema.org",
                "@graph": [{
                "@type": "BlogPosting",
                "@id": articleUrl,
                headline: cleanMeta(post?.seoTitle || title, 110),
                description: cleanMeta(post?.seoDescription || post?.excerpt || "", 300),
                image: image ? [image] : [`${SITE_CONFIG.url}/og-image.png`],
                datePublished: publishedIso,
                dateModified: modifiedIso,
                url: articleUrl,
                inLanguage: "en",
                author: {
                  "@type": "Organization",
                  "@id": `${SITE_CONFIG.url}/#organization`,
                  name: "BuzingBee",
                  url: SITE_CONFIG.url,
                },
                publisher: {
                  "@type": "Organization",
                  "@id": `${SITE_CONFIG.url}/#organization`,
                  name: "BuzingBee",
                  logo: {
                    "@type": "ImageObject",
                    url: `${SITE_CONFIG.url}/android-chrome-512x512.png`,
                    width: 512,
                    height: 512,
                  },
                },
                isPartOf: {
                  "@type": "Blog",
                  "@id": `${SITE_CONFIG.url}/blog`,
                  name: "BuzingBee Blog",
                },
                mainEntityOfPage: {
                  "@type": "WebPage",
                  "@id": articleUrl,
                },
                },
                breadcrumbList(crumbs),
                ],
              }),
            }}
          />
        </div>

        <ArticleSidebar headings={headings} minutes={minutes} articleId="article-body" />
        </div>

        {recommendedBlogs.length ? (
          <div className="mt-16 border-t border-border pt-10">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
                  Recommended Blogs
                </p>
                <h2 className="heading-sub mt-2">
                  <GradientTitle>More articles you may like</GradientTitle>
                </h2>
              </div>

              <Link
                href="/blog"
                className="text-sm font-semibold text-accent transition hover:text-accent/80"
              >
                View all blogs
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {recommendedBlogs.map((blog, index) => (
                <BlogCard
                  key={blog.id}
                  title={blog.title}
                  excerpt={blog.excerpt}
                  category={blog.category}
                  date={blog.date}
                  image={blog.image}
                  slug={blog.slug}
                  index={index}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

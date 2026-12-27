import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const SITE_URL = (process.env.SITE_URL || "https://buzingbee.com").replace(
  /\/$/,
  "",
);
const FALLBACK_BLOG_API_URL = "https://api.buzingbee.com/api/blog";

const resolvedBlogApiUrl = () => {
  const raw =
    process.env.BLOG_API_URL ||
    process.env.NEXT_PUBLIC_BLOG_API_URL ||
    FALLBACK_BLOG_API_URL;

  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    console.warn(
      `Invalid BLOG_API_URL value "${raw}". Using fallback ${FALLBACK_BLOG_API_URL}.`,
    );
    return FALLBACK_BLOG_API_URL;
  }

  return raw.replace(/\?+$/, "");
};

// slugs that 301 elsewhere (see next.config.js): a sitemap must list final URLs only
const REDIRECTED_SLUGS = new Set(
  JSON.parse(await readFile(resolve(process.cwd(), "lib", "blogRedirects.json"), "utf8")).redirects.map(
    ([from]) => from,
  ),
);

const STATIC_ROUTES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/about", changefreq: "monthly", priority: "0.8" },
  { path: "/services", changefreq: "monthly", priority: "0.9" },
  { path: "/services/shopify-development", changefreq: "monthly", priority: "0.9" },
  { path: "/services/performance-marketing", changefreq: "monthly", priority: "0.9" },
  { path: "/services/ai-automation", changefreq: "monthly", priority: "0.9" },
  // keep in step with lib/servicePages.ts
  { path: "/services/whatsapp-automation", changefreq: "monthly", priority: "0.9" },
  { path: "/services/seo", changefreq: "monthly", priority: "0.9" },
  { path: "/services/ai-seo-geo", changefreq: "monthly", priority: "0.9" },
  { path: "/services/social-media-marketing", changefreq: "monthly", priority: "0.9" },
  { path: "/services/website-development", changefreq: "monthly", priority: "0.9" },
  { path: "/services/digital-marketing-agency-dhanbad", changefreq: "monthly", priority: "0.9" },
  { path: "/services/website-development-company-dhanbad", changefreq: "monthly", priority: "0.9" },
  { path: "/pricing", changefreq: "monthly", priority: "0.8" },
  { path: "/startup", changefreq: "monthly", priority: "0.8" },
  { path: "/portfolio", changefreq: "monthly", priority: "0.8" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/contact", changefreq: "monthly", priority: "0.7" },
  { path: "/terms-and-conditions", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/refund-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/grievance-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/cookie-policy", changefreq: "yearly", priority: "0.3" },
];

const normalizeBlogPayload = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.blogs)) return payload.blogs;
  return [];
};

const escapeXml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");

const toDay = (value) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().split("T")[0];
};

// last real change of a CMS item; empty means "omit <lastmod>" (it's optional, and a fake "today" teaches crawlers to ignore it).
// Not updatedAt: until Dec 2026 every page view bumped it, so it says "last viewed", not "last edited".
const lastmodOf = (item) =>
  [toDay(item?.contentUpdatedAt), toDay(item?.publishedAt || item?.createdAt)].filter(Boolean).sort().pop() || "";

const newest = (routes) => routes.map((r) => r.lastmod).filter(Boolean).sort().pop() || "";

// illustrative, hidden on the site: keep in step with DEMO_SLUGS in lib/caseStudy.ts
const DEMO_CASE_STUDIES = new Set([
  "building-a-scalable-real-estate-lead-generation-system-with-google-ads-meta-ads-seo",
]);

const fetchCaseStudyRoutes = async () => {
  const url = blogApiUrlToCaseStudies(resolvedBlogApiUrl());
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const payload = await response.json();
    const items = Array.isArray(payload) ? payload : payload?.caseStudies || payload?.data || [];
    return items
      .filter((cs) => cs?.slug && (!cs.status || cs.status === "published"))
      .filter((cs) => !DEMO_CASE_STUDIES.has(cs.slug))
      .map((cs) => ({
        path: `/case-studies/${encodeURIComponent(String(cs.slug).trim())}`,
        changefreq: "monthly",
        priority: "0.7",
        lastmod: lastmodOf(cs),
      }));
  } catch {
    return [];
  }
};

const blogApiUrlToCaseStudies = (blogUrl) =>
  process.env.CASE_STUDY_API_URL || blogUrl.replace("/blog", "/case-studies");

const fetchBlogRoutes = async () => {
  const blogApiUrl = resolvedBlogApiUrl();

  try {
    const response = await fetch(blogApiUrl);
    if (!response.ok) return [];

    const payload = await response.json();
    const blogs = normalizeBlogPayload(payload);

    const slugs = blogs
      .filter((blog) => blog?.status === "published" && blog?.slug)
      .map((blog) => String(blog.slug).trim())
      .filter((slug) => slug && !REDIRECTED_SLUGS.has(slug));

    return [...new Set(slugs)].map((slug) => ({
      blog: blogs.find((b) => String(b?.slug).trim() === slug),
      path: `/blog/${encodeURIComponent(slug)}`,
      changefreq: "weekly",
      priority: "0.7",
      lastmod: lastmodOf(blogs.find((blog) => String(blog?.slug).trim() === slug)),
    }));
  } catch {
    return [];
  }
};

const makeUrlTag = ({ path, changefreq, priority, lastmod }) => {
  const loc = `${SITE_URL}${path}`;
  return [
    "  <url>",
    `    <loc>${escapeXml(loc)}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ].join("\n");
};

const clip = (text, max) => {
  const clean = String(text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/^\s*(meta\s+)?(title|description)\s*:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : clean;
};

// rewrite the "## Blog posts" section of public/llms.txt; on an API failure the old list stays
const writeLlmsBlogSection = async (blogRoutes) => {
  if (!blogRoutes.length) return;
  const llmsPath = resolve(process.cwd(), "public", "llms.txt");
  const current = await readFile(llmsPath, "utf8");
  const start = current.indexOf("## Blog posts");
  if (start === -1) return;
  const next = current.indexOf("\n## ", start + 1);
  const lines = blogRoutes.map(({ blog, path }) => {
    const title = clip(blog?.seo?.title || blog?.title, 110);
    const about = clip(blog?.seo?.description || blog?.excerpt, 160);
    return `- [${title.replace(/[[\]]/g, "")}](${SITE_URL}${path})${about ? `: ${about}` : ""}`;
  });
  const section = [
    "## Blog posts",
    "",
    "<!-- this list is rewritten from the blog API by scripts/generate-sitemap.mjs on every build -->",
    "",
    ...lines,
    "",
  ].join("\n");
  const updated = current.slice(0, start) + section + (next === -1 ? "" : current.slice(next));
  await writeFile(llmsPath, updated, "utf8");
  console.log(`Listed ${lines.length} blog posts in public/llms.txt`);
};

const run = async () => {
  const [blogRoutes, caseStudyRoutes] = await Promise.all([
    fetchBlogRoutes(),
    fetchCaseStudyRoutes(),
  ]);

  // listing pages change when their newest item does; /case-studies is left out while it's empty (noindex)
  await writeLlmsBlogSection(blogRoutes);

  const allRoutes = [
    ...STATIC_ROUTES.map((route) =>
      route.path === "/blog" ? { ...route, lastmod: newest(blogRoutes) } : route,
    ),
    ...(caseStudyRoutes.length
      ? [{ path: "/case-studies", changefreq: "weekly", priority: "0.8", lastmod: newest(caseStudyRoutes) }]
      : []),
    ...blogRoutes,
    ...caseStudyRoutes,
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...allRoutes.map(makeUrlTag),
    "</urlset>",
    "",
  ].join("\n");

  const outputPath = resolve(process.cwd(), "public", "sitemap.xml");
  await writeFile(outputPath, xml, "utf8");

  console.log(
    `Generated sitemap with ${allRoutes.length} URLs at public/sitemap.xml`,
  );
};

run();

import { cache } from "react";
import { redirects as BLOG_REDIRECTS } from "@/lib/blogRedirects.json";

// slugs that 301 elsewhere (next.config.js): never list or link them
const REDIRECTED_SLUGS = new Set(BLOG_REDIRECTS.map(([from]) => from));
export interface BlogApiItem {
  _id?: string;
  id?: string | number;
  title?: string;
  excerpt?: string;
  category?: string;
  image?: string;
  content?: string;
  slug?: string;
  publishedAt?: string;
  createdAt?: string;
  /** last reader-visible edit (title, text, image, SEO); views don't move it */
  contentUpdatedAt?: string;
  status?: string;
  views?: number;
  uniqueVisitors?: number;
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[] | string;
    canonicalUrl?: string;
    ogImage?: string;
  };
}

export interface BlogCardItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  image: string;
  slug: string;
  /** unique visitors; null when the API doesn't report it */
  views: number | null;
}

export interface BlogPostItem extends BlogCardItem {
  /** ISO 8601 publish time; undefined when unknown */
  publishedIso?: string;
  /** ISO 8601 last real edit, never earlier than publishedIso */
  modifiedIso?: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  canonicalUrl: string;
}

const readBlogApiUrl = () => {
  const value =
    process.env.BLOG_API_URL || process.env.NEXT_PUBLIC_BLOG_API_URL || "";

  return typeof value === "string" ? value.trim() : "";
};

const readBlogApiOrigin = (blogApiUrl: string) => {
  try {
    return new URL(blogApiUrl).origin;
  } catch {
    return "";
  }
};

const normalizePayload = (payload: unknown): BlogApiItem[] => {
  if (Array.isArray(payload)) {
    return payload as BlogApiItem[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as { data?: BlogApiItem[] }).data)
  ) {
    return (payload as { data: BlogApiItem[] }).data;
  }

  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as { blogs?: BlogApiItem[] }).blogs)
  ) {
    return (payload as { blogs: BlogApiItem[] }).blogs;
  }

  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as { posts?: BlogApiItem[] }).posts)
  ) {
    return (payload as { posts: BlogApiItem[] }).posts;
  }

  return [];
};

const toReadableDate = (value?: string) => {
  if (!value) return "Recent";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Recent";

  return parsed.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const toIso = (value?: string) => {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

// publish date, and the last real edit (falls back to the publish date; never before it)
export const articleDates = (item: {
  publishedAt?: string;
  createdAt?: string;
  contentUpdatedAt?: string;
}) => {
  const publishedIso = toIso(item.publishedAt || item.createdAt);
  const editedIso = toIso(item.contentUpdatedAt);
  const modifiedIso =
    editedIso && (!publishedIso || editedIso > publishedIso) ? editedIso : publishedIso;
  return { publishedIso, modifiedIso };
};

const toSlug = (title = "") =>
  title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const normalizeKeywords = (value?: string[] | string): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const normalizeImageUrl = (value?: string, apiOrigin?: string) => {
  if (!value) return "";

  const trimmed = value.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }

  if (trimmed.startsWith("http://")) {
    return trimmed.replace(/^http:\/\//, "https://");
  }

  if (trimmed.startsWith("https://")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return apiOrigin ? `${apiOrigin}${trimmed}` : trimmed;
  }

  return apiOrigin ? `${apiOrigin}/${trimmed.replace(/^\/+/, "")}` : trimmed;
};

// Cached per request so generateMetadata and the page share one fetch (one view count).
// Returns null only when the API answers and the slug is unknown; network/API errors throw.
export const fetchBlogBySlug = cache(async (
  slug: string,
): Promise<BlogPostItem | null> => {
  const blogApiUrl = resolvedBlogApiUrl();
  const blogApiOrigin = readBlogApiOrigin(blogApiUrl);
  const encodedSlug = encodeURIComponent(String(slug || "").trim());

  const response = await fetch(
    `${blogApiUrl}/slug/${encodedSlug}?trackView=true`,
    {
      cache: "no-store",
    },
  );

  if (response.ok) {
    const payload = await response.json();
    const raw = payload?.blog;

    if (raw && typeof raw === "object") {
      const indexFallback = 0;
      return {
        id: String(raw._id || raw.id || indexFallback),
        title: raw.title || "Untitled Blog",
        excerpt:
          raw.excerpt ||
          raw.seo?.description ||
          "Read full details in the article.",
        category: raw.category || "Blog",
        date: toReadableDate(raw.publishedAt || raw.createdAt),
        image: normalizeImageUrl(
          raw.image || raw.seo?.ogImage,
          blogApiOrigin,
        ),
        slug: raw.slug || toSlug(raw.title || slug || "blog"),
        ...articleDates(raw),
        views: raw.uniqueVisitors == null ? null : Number(raw.uniqueVisitors) || 0, // the site shows unique visitors only
        content: raw.content || "",
        seoTitle: raw.seo?.title || raw.title || "BuzingBee Blog",
        seoDescription:
          raw.seo?.description ||
          raw.excerpt ||
          "Read full details in the article.",
        seoKeywords: normalizeKeywords(raw.seo?.keywords),
        canonicalUrl: raw.seo?.canonicalUrl || "",
      };
    }
  }

  const all = await fetchBlogPosts();
  const requested = String(slug || "")
    .trim()
    .toLowerCase();

  return (
    all.find((b) => b.slug.toLowerCase() === requested) ||
    all.find((b) => toSlug(b.title).toLowerCase() === requested) ||
    null
  );
});

const FALLBACK_BLOG_API_URL = "https://api.buzingbee.com/api/blog";

const resolvedBlogApiUrl = (): string => {
  const raw = readBlogApiUrl() || FALLBACK_BLOG_API_URL;
  // Validate it's a proper http(s) URL; if not, fall back to hardcoded default
  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    console.warn(
      `[blog] BLOG_API_URL value "${raw}" is not a valid URL. Using fallback.`,
    );
    return FALLBACK_BLOG_API_URL;
  }
  // Strip trailing ? which can cause DNS lookup issues on some platforms
  return raw.replace(/\?+$/, "");
};

export const fetchBlogCards = async (init?: RequestInit): Promise<BlogCardItem[]> => {
  const posts = await fetchBlogPosts(init);

  return posts.map(
    ({ id, title, excerpt, category, date, image, slug, views }) => ({
      id,
      title,
      excerpt,
      category,
      date,
      image,
      slug,
      views,
    }),
  );
};

export const fetchBlogPosts = async (init: RequestInit = { cache: "no-store" }): Promise<BlogPostItem[]> => {
  const blogApiUrl = resolvedBlogApiUrl();

  const blogApiOrigin = readBlogApiOrigin(blogApiUrl);

  console.log(`[blog] Fetching from: ${blogApiUrl}`);

  const response = await fetch(blogApiUrl, init);

  if (!response.ok) {
    throw new Error(
      `Unable to fetch blog posts from ${blogApiUrl} (${response.status})`,
    );
  }

  const payload = await response.json();
  const blogs = normalizePayload(payload)
    .filter(
      (blog) =>
        !blog?.status || blog.status.trim().toLowerCase() === "published",
    )
    .filter((blog) => blog?.title)
    .filter((blog) => !blog.slug || !REDIRECTED_SLUGS.has(blog.slug.trim()));

  return blogs.map((blog, index) => ({
    id: String(blog._id || blog.id || index),
    title: blog.title || "Untitled Blog",
    excerpt:
      blog.excerpt ||
      blog.seo?.description ||
      "Read full details in the article.",
    category: blog.category || "Blog",
    date: toReadableDate(blog.publishedAt || blog.createdAt),
    image: normalizeImageUrl(blog.image || blog.seo?.ogImage, blogApiOrigin),
    slug: blog.slug || toSlug(blog.title || `blog-${index + 1}`),
    ...articleDates(blog),
    views: blog.uniqueVisitors == null ? null : Number(blog.uniqueVisitors) || 0, // the site shows unique visitors only
    content: blog.content || "",
    seoTitle: blog.seo?.title || blog.title || "BuzingBee Blog",
    seoDescription:
      blog.seo?.description ||
      blog.excerpt ||
      "Read full details in the article.",
    seoKeywords: normalizeKeywords(blog.seo?.keywords),
    canonicalUrl: blog.seo?.canonicalUrl || "",
  }));
};

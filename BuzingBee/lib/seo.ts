import { SITE_CONFIG } from "@/lib/constants";

// JSON-LD goes inside <script>: escape "<" so a CMS title holding "</script>" cannot close the tag
export const jsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

const BASE_URL = SITE_CONFIG.url.replace(/\/$/, "");

export const canonicalForPath = (path: string) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
};

export const resolveCmsCanonical = (
  candidate: string | undefined,
  fallbackPath: string,
) => {
  const fallback = canonicalForPath(fallbackPath);

  if (!candidate || !candidate.trim()) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, BASE_URL);
    const hostMatches = parsed.hostname === new URL(BASE_URL).hostname;

    if (!hostMatches) {
      return fallback;
    }

    parsed.protocol = "https:";
    parsed.hash = "";
    parsed.search = "";

    if (parsed.pathname !== "/") {
      parsed.pathname = parsed.pathname.replace(/\/+$/, "");
    }

    return parsed.toString();
  } catch {
    return fallback;
  }
};

export type Crumb = { name: string; path: string };

// schema.org BreadcrumbList for a trail like Home › Blog › Post (paths are site-relative)
export const breadcrumbList = (crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: canonicalForPath(c.path),
  })),
});

// "December 18, 2026", the format the CMS dates show in elsewhere on the site
export const readableDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "";

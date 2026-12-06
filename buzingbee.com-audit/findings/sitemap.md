# Sitemap findings (audit 2026-12-06)

Scope: https://buzingbee.com/sitemap.xml (single urlset, declared in robots.txt, HTTP 200, valid XML, 48 unique URLs: 17 static, 31 blog posts, 0 case studies). Crawl: 57 URLs, all 200.

## Findings

### 1. High - Redirecting URL listed in sitemap (duplicate blog post published in CMS)
- Evidence: `/blog/top-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses-2026` is in the sitemap (lastmod 2026-12-01). Crawl shows 1 redirect hop to `/blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses` (next.config.js line 58, permanent). Live API https://api.buzingbee.com/api/blog returns BOTH slugs with status "published" (best-...: updatedAt 2026-12-06, top-...-2026: updatedAt 2026-12-01). The generator only filters `status === "published"` and never consults the redirect table, so the CMS leftover is emitted. It is the only sitemap URL that redirects. Both posts also carry near-identical titles ("Top ..." vs "Best ... AI Digital Marketing Agency in Jharkhand"), so the CMS duplicate is itself a content-consolidation leftover.
- Recommendation: (a) Root cause, CMS: unpublish or delete the "top-...-2026" post (keep the redirect). (b) Guard in generator so it cannot recur: load redirects from next.config.js and drop any route whose path is a redirect source (patch below). Also log a warning on drops.
- Effort: Low. Surface: Codebase/CMS. verify_check: after rebuild, `grep -c "top-ai-digital-marketing-agency" public/sitemap.xml` returns 0; every sitemap URL returns 200 with no redirect.

Patch for scripts/generate-sitemap.mjs:
```js
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const loadRedirectSources = async () => {
  try {
    const cfg = require(resolve(process.cwd(), "next.config.js"));
    const list = typeof cfg.redirects === "function" ? await cfg.redirects() : [];
    return new Set(list.filter((r) => !r.source.includes(":") && !r.source.includes("(")).map((r) => r.source));
  } catch { return new Set(); }
};
// in run(): after building allRoutes
const redirected = await loadRedirectSources();
const routes = allRoutes.filter((r) => !redirected.has(r.path) || (console.warn(`Skipping redirected ${r.path}`), false));
// then map `routes` instead of `allRoutes`
```
(If next.config.js is ESM, use `await import()` instead of require.)

### 2. Medium - Static routes have no lastmod; blog index lastmod is derived
- Evidence: 17 of 48 URLs (all static, except /blog) have no `<lastmod>`; 31 posts + /blog have lastmod from CMS updatedAt (range 2026-12-01 to 2026-12-05). Omitting a fake date is correct. Note lastmod uses updatedAt, which moves on any CMS edit (13 posts share 2026-12-05, 31 posts clustered within 5 days, suggesting a bulk edit); if updates are metadata-only, it overstates significance.
- Recommendation: Add a `lastmod` per static route using last git commit date of the page source (e.g. `git log -1 --format=%cs -- src/app/<route>`), or a hand-maintained date. Only bump post lastmod on content edits (prefer a dedicated `contentUpdatedAt` field if the CMS has one; else keep updatedAt). Prefer ISO full datetime is optional; date-only is valid.
- Effort: Low-Medium. Surface: Codebase/CMS. verify_check: lastmod_count equals url_count; lastmod_identical_share well below 1.0.

### 3. Low - Parameterised /contact URLs are crawled but correctly absent from sitemap
- Evidence: 9 `/contact?service=...|plan=...|intent=...` URLs in the crawl (inlinks 1 each), canonical -> `/contact`; none in sitemap. Duplicate title/description group in crawl summary.
- Recommendation: Keep them out of the sitemap (already correct). Optional: reduce internal links to parameterised URLs or use buttons/POST-less prefill via state so crawlers do not discover them; canonical already consolidates.
- Effort: Low. Surface: Codebase. verify_check: sitemap contains no `?`; canonical on parameter URLs = `/contact`.

### 4. Low - Remove changefreq and priority
- Evidence: all 48 entries carry both tags; Google ignores them. Priorities are flat/arbitrary (legal pages 0.3, services 0.9).
- Recommendation: delete `changefreq`/`priority` from STATIC_ROUTES, fetch functions and makeUrlTag (smaller file, no behaviour change).
- Effort: Low. Surface: Codebase. verify_check: `grep -c "<priority>" public/sitemap.xml` returns 0.

### 5. Low - Sitemap generated only at build time; fetch failures silently yield a blog-less sitemap
- Evidence: `fetchBlogRoutes` and `fetchCaseStudyRoutes` return `[]` on any non-OK or exception; a transient API outage during build would ship a sitemap with 0 posts and no error. Sitemap lastmods (12-05) are already behind CMS (best-... updated 12-06) until next deploy.
- Recommendation: Fail the build (process.exit(1)) or keep the previous sitemap when the blog API fails or returns 0 posts; add a CMS publish webhook to trigger rebuild, or serve sitemap via app/sitemap.ts with revalidate.
- Effort: Medium. Surface: Codebase/CMS. verify_check: simulate bad BLOG_API_URL; build must fail rather than emit a 17-URL sitemap.

### 6. Info - Image / news sitemaps not needed
- Evidence: service business site; no news publisher status; blog images are in-page and discoverable. Google no longer needs image sitemaps for standard `<img>` markup.
- Recommendation: skip news sitemap; image sitemap optional later only if key imagery is JS-loaded.
- Effort: n/a. Surface: Codebase. verify_check: none.

### 7. Info - Quality gates
- Evidence: no location pages in sitemap (0 of 48); 30+/50+ location thresholds not triggered. Case studies page excluded while empty (API returns count 0) - correct, as it is noindex. When first case study is published, generator adds /case-studies and items automatically; confirm page flips to index.
- Recommendation: none now. Re-check when programmatic location pages are added.

## Coverage (sitemap vs crawl)
- Sitemap URLs not crawled: 0. Crawled indexable pages missing from sitemap: 0 (only 9 canonicalised /contact parameter variants, correctly excluded). Duplicate URLs: 0. Non-200: 0. Cross-host: 0. Only redirect: finding 1.

## What works
- Valid XML, correct namespace, declared in robots.txt, 200 response, 48 unique absolute https URLs on canonical host.
- Under all limits (48 URLs vs 50,000).
- Blog and listing lastmod come from CMS data, no fake "today" dates.
- Draft/unpublished posts and empty /case-studies excluded; slugs URL-encoded and XML-escaped.
- All sitemap URLs crawled and canonical-matching apart from finding 1.

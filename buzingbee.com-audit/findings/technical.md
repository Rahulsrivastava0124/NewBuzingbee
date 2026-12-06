# Technical SEO findings: buzingbee.com (2026-12-06)

Score: 78/100. Solid crawl/index/HTTPS foundation with zero broken links; deducted for keyword-stuffed 380-470 char blog titles, overlong descriptions, redirecting sitemap URL, missing security headers, and no www SAN.

## T1 [High] Blog titles stuffed with keyword lists (381 and 470 chars) on 3 URLs
- Evidence: Crawl title_len: /blog/top-10-best-real-estate-marketing-agencies-in-dhanbad-2026 = 470; /blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses = 381 (same title on redirected /blog/top-ai-...-2026 alias). Live <title> contains 8+ comma-separated variants. Also 24 of 56 crawled pages have title >60 chars (e.g. /blog/is-instagram-down-today-... 124).
- Fix: Rewrite the seoTitle in the CMS (api.buzingbee.com) to one 50-60 char title per post; render via generateMetadata in app/blog/[slug]/page.tsx. Move extra variants into body/H2s.
- Effort: Low | Surface: Codebase/CMS
- Verify: curl page and confirm <title> <=60 chars; re-run crawl_site.py title_len

## T2 [Medium] Sitemap lists a URL that 308-redirects (lead 1 CONFIRMED)
- Evidence: sitemap.xml contains /blog/top-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses-2026; curl -I returns 308 Location /blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses (next.config.js redirects()). Both URLs are in the sitemap (48 URLs), so the destination is also listed; the crawl followed 1 hop.
- Fix: Exclude redirected slugs in scripts/generate-sitemap.mjs (filter against the redirect source list) or unpublish/rename the CMS post; regenerate public/sitemap.xml.
- Effort: Low | Surface: Codebase/CMS
- Verify: grep sitemap.xml for the top-ai... slug returns 0; curl -I on every sitemap URL returns 200

## T3 [Medium] Parameterised /contact?service= and ?plan= URLs are internally linked and crawlable (lead 4 CONFIRMED, low risk)
- Evidence: crawl-summary: 10 /contact?... URLs, each 200 with 1 inlink, identical title/description/H1, canonical https://buzingbee.com/contact. robots.txt does not block them. Canonical contains the duplication, so no index risk, but crawl budget and duplicate-content reports are inflated; /contact has only ~109-127 words.
- Fix: Keep canonical (works). Optionally pass service/plan via button state or a #fragment instead of a query string in CTA links, or add Disallow: /contact?*; do not add noindex. Add more on-page content on /contact (address, hours, FAQ).
- Effort: Low | Surface: Codebase/CMS
- Verify: crawl shows 0 /contact?param URLs; /contact canonical unchanged

## T4 [Low] Security headers missing besides HSTS (lead 2 CONFIRMED)
- Evidence: transport_check: HSTS max-age=63072000 only (no includeSubDomains/preload); no CSP, X-Content-Type-Options, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy. X-Powered-By: Next.js is sent. headers() in next.config.js sets only HSTS. TLS valid (Let's Encrypt, TLS 1.3).
- Fix: In next.config.js headers() add X-Content-Type-Options: nosniff, X-Frame-Options SAMEORIGIN (or CSP frame-ancestors 'self'), Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy, a CSP (start report-only); set poweredByHeader:false; add includeSubDomains once all subdomains (e.g. api.) are HTTPS-only.
- Effort: Low | Surface: Codebase/CMS
- Verify: transport_check.py shows 0 findings, no X-Powered-By

## T5 [Medium] TLS certificate does not cover www and expires in 38 days
- Evidence: SAN is only buzingbee.com (covers_sibling=false); not_after 2027-01-13, days_until_expiry=38. www.buzingbee.com currently redirects and works (curl follows 308), but a strict client without a www cert would hit a TLS error before the redirect. Let's Encrypt auto-renewal not verifiable from outside.
- Fix: Add www.buzingbee.com as SAN (certbot/hosting panel) and confirm auto-renew is active.
- Effort: Low | Surface: Hosting/DNS
- Verify: openssl s_client for both hosts shows valid cert; renewal date moves ~60 days out

## T6 [Low] http://www redirects in two hops
- Evidence: curl -I http://www.buzingbee.com/about -> 308 https://www.buzingbee.com/about -> 308 https://buzingbee.com/about (2 hops). http://buzingbee.com/ is 1 hop 301. Trailing slash /about/ -> 308 /about OK.
- Fix: Add a host-level (proxy/DNS panel) rule redirecting http://www and https://www directly to https://apex in one hop.
- Effort: Low | Surface: Hosting/DNS
- Verify: curl -sIL http://www.buzingbee.com/ shows 1 redirect

## T7 [Info] Homepage cache headers: s-maxage=31536000 with X-Nextjs-Cache HIT (lead 3 CONFIRMED, partially a non-issue)
- Evidence: Homepage Cache-Control: s-maxage=31536000 (no max-age, so browsers revalidate via ETag); X-Nextjs-Cache: HIT, X-Nextjs-Prerender:1. /contact?service=seo returns identical header. Risk: a shared/CDN cache would keep stale HTML for a year if revalidation/purge is not triggered after CMS edits; robots.txt itself is max-age=0. Not observed stale.
- Fix: Confirm app/page.tsx uses revalidate/ISR (e.g. export const revalidate=3600) and that CMS publish triggers revalidatePath; if a CDN sits in front, cap s-maxage.
- Effort: Low | Surface: Codebase/CMS
- Verify: edit CMS content and confirm homepage/blog updates within the intended window

## T8 [Medium] Homepage images: 12 of 34 lack width/height and first in-content image is lazy-loaded
- Evidence: page_checks: images-missing-dimensions (/brands/google.svg, meta.svg, instagram.svg, youtube.svg, linkedin.svg +7), first-image-lazy-loaded on /brands/google.svg. Blog sample: 4 of 8 images (r2.dev CDN) lack dimensions. Lab-only CLS/LCP risk; no CrUX data.
- Fix: Add width/height (or next/image with dimensions) to brand logos and blog cover images; use loading=eager/priority for the first above-fold image in the homepage component.
- Effort: Low | Surface: Codebase/CMS
- Verify: page_checks.py shows 0 findings; Lighthouse CLS

## T9 [Medium] Blog meta descriptions too long; long titles also affect snippets
- Evidence: page_checks on /blog/get-business-recommended-by-google-ai: description 185 chars (limit 160). Crawl: 20+ posts with desc_len 170-271 (best-ai... 271, human-generated-vs-ai... 235). Blog page weight 346 KB HTML, 4258 words fine.
- Fix: Trim metaDescription in CMS to 120-160 chars (validate length in the CMS form).
- Effort: Low | Surface: Codebase/CMS
- Verify: crawl desc_len <=160

## T10 [Low] Thin / low-content indexable pages
- Evidence: thin_pages_under_300w: /contact (109-127 words), /portfolio (144), /pricing (220), /cookie-policy (282), /services/ai-automation 326 (ok). /contact is a form page; portfolio and pricing are indexable commercial pages.
- Fix: Add descriptive copy, case-study text and FAQs to app/portfolio and app/pricing pages.
- Effort: Medium | Surface: Codebase/CMS
- Verify: word_count >=300 in crawl

## T11 [Low] 404 page emits two robots meta tags
- Evidence: GET /nonexistent-xyz returns 404 with both <meta name=robots content=noindex> and <meta name=robots content="index, follow">. Status code 404 governs, and Google takes the most restrictive directive, so low risk.
- Fix: Have app/layout.tsx metadata robots not apply to not-found.tsx, or leave as is.
- Effort: Low | Surface: Codebase/CMS
- Verify: only one robots meta on 404 response

## T12 [Low] No IndexNow implementation; sitemap lacks lastmod for part of URLs
- Evidence: https://buzingbee.com/indexnow.txt -> 404; no IndexNow reference in BuzingBee/scripts, public or package.json. Live sitemap has 32 lastmod tags for 48 URLs (cached raw/sitemap.xml shows none, so the file may differ from live); changefreq/priority present (ignored by Google).
- Fix: Optional for Bing/Yandex/Naver: add a key file in public/ and ping https://api.indexnow.org/indexnow on CMS publish. Emit accurate lastmod for every URL in scripts/generate-sitemap.mjs.
- Effort: Low | Surface: Codebase/CMS
- Verify: key file returns 200; sitemap lastmod count = URL count

## T13 [Info] robots.txt blocks AI/SEO tools selectively; no AI crawler rules
- Evidence: robots.txt blocks MJ12bot, AhrefsBot, SemrushBot, DotBot, baiduspider; User-agent * allows all except /api/; sitemap declared and validated (200, urlset, 48 URLs). GPTBot/ClaudeBot/PerplexityBot are allowed by default. llms.txt present. Blocking AhrefsBot/SemrushBot prevents backlink-tool crawling of the site (competitors cannot see, but neither can your own audits).
- Fix: Decide AI-crawler policy deliberately; keep Disallow: /api/. Consider allowing AhrefsBot/SemrushBot if you use them.
- Effort: Low | Surface: Codebase/CMS
- Verify: robots.txt reviewed

## What works
- HTTPS everywhere with TLS 1.3, valid LE cert, http->https 301 in one hop, www->apex 308, trailing-slash normalised to non-slash
- robots.txt valid, sitemap declared and validated (48 URLs, all 200, 0 broken internal links, 0 orphans, 0 redirect chains in crawl)
- Self-referencing canonicals on all 57 pages, param URLs canonicalise to /contact
- Server-rendered/prerendered HTML (not an SPA), single H1, no heading skips, viewport meta present, valid JSON-LD (0 invalid), complete OG tags, hreflang n/a
- Homepage 279 KB HTML, 929 DOM nodes (fine); 0 images missing alt; custom 404 returns real 404

Core Web Vitals: lab/source inspection only; LCP/INP/CLS not measured (null).

# Performance (CWV) - buzingbee.com, 2026-12-06
**Score: 68/100** - Fast TTFB and cached HTML, but ~550 KB gzip (1.8 MB decoded) JS on every page gives high lab TBT (INP risk). No field data.

## Data sources
PSI keyless: rate limited. CrUX: no key. Local Lighthouse: timed out (180 s). Lab: Playwright Chromium 155, Pixel 5, 150 ms RTT / 1.6 Mbps, 4x CPU, single run. Not Lighthouse; treat as indicative.

## Measured (mobile lab)
| Page | LCP | TTFB | CLS | TBT | JS gzip | JS files |
|---|---|---|---|---|---|---|
| / | 2.12 s (hero p text) | 151 ms | 0.093 | 5.8 s | 538 KB | 20 |
| blog/ai-digital-marketing-india-2026-delhi-ncr | 1.04 s (h1) | 335 ms | 0.0001 | 1.1 s | 558 KB | 23 |
| services/shopify-development | 1.00 s (p) | 169 ms | 0.0004 | 1.1 s | 560 KB | 25 |

## Findings
1. High - ~550 KB gzip JS everywhere. Lazy-load TeamSection/Lanyard (three), CanvasRevealEffect, gsap, rough-notation via next/dynamic; merge framer-motion and motion; bundle-analyze. Effort Medium, Codebase. Verify: TBT <300 ms, first-load JS <200 KB.
2. Medium - Home CLS 0.093 borderline throttled; reserve space for counters/animations, font fallback metrics. Low, Codebase. Verify: CLS p75 <=0.1.
3. Medium - 5 OTF fonts (~45 KB each), preload disabled; convert to WOFF2, subset, preload 400/600. Low, Codebase.
4. Medium - 279 KB HTML w/ inlined CSS + RSC payload; trim. Medium, Codebase.
5. Medium - Team/lanyard images 100-288 KB; next/image, AVIF, lazy. Low, Codebase.
6. Low - public/ assets (logo) max-age=0; add long-cache headers() rule. Low, Codebase.
7. Low - analytics beacon to api.buzingbee.com on load; defer to idle. Low, Codebase.
8. Info - No field data; add Google API key, rerun pagespeed_check.py/crux_history.py. Low, Off-Site Accounts.

## What works
TTFB 150-335 ms, edge-cached HTML, gzip + HTTP/3, immutable hashed assets, no third-party tag scripts, small DOM, logo preloaded with dimensions, font-display swap.

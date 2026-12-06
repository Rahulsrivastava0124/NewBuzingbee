# SXO Findings (BuzingBee, 2026-12-06)
SXO Gap Score: 41/100 (analyst estimate; separate from SEO Health Score).

## Lead finding: page-type mismatch / missing pages
| Query | SERP dominant type (confidence) | BuzingBee owner URL | Mismatch |
|---|---|---|---|
| digital marketing agency in dhanbad | Directory/IndiaMART + city Service Pages + listicles (~60%) | NEW Dhanbad-titled service page; homepage retitled | HIGH |
| seo company in dhanbad | Directory + city Service Pages (~60%) | NEW /services/seo | CRITICAL (no page) |
| website development company in dhanbad | Directory/IndiaMART/TechBehemoths (~70%) | NEW /services/website-development | CRITICAL (no page) |
| shopify development agency india | Directory/Comparison: Clutch, DesignRush (~85%) | /services/shopify-development (long tail) | HIGH |
| ai automation agency india | Directory + service pages + how-to guides (~65%) | /services/ai-automation | MEDIUM |
| social media marketing agency dhanbad | IndiaMART + OwlClaw city/sector pages (~65%) | NEW /services/social-media-marketing | CRITICAL (no page) |

## SERP Features & Question Signals
| Feature | Status |
|---|---|
| AI Overview, Featured Snippet, Local pack, Video/Image | Not observable via WebSearch; unconfirmed (local pack likely for Dhanbad queries, inferred) |
| PAA | Hidden. Question-mining fallback (live Google PAA box hidden in WebSearch): cost in Dhanbad; Rs 3-5k vs Rs 15-30k benchmark; who has reviews/case studies; how to start an AI agency |
| Discussions/Forums | None seen; directories and IndiaMART instead |
| Related searches | Not exposed; "courses in dhanbad" results show learner intent mixed into head terms |

## Zero-click generic queries (explained, not proven)
"digital marketing" and "social media marketing" carry no Dhanbad or buy intent; SERPs mix courses, definitions, national brands. A pos 3.8 average with 0 clicks fits impressions served below ads/AI Overview/packs or to non-buyers. The local-modified query converted at 4.0% (8/201). Confirm in live GSC.

## Persona scores (R/C/T/A, 100; estimates, low confidence for /pricing and services)
- Clinic owner: homepage 53, /services/* 48, /pricing 50
- D2C Shopify founder: homepage 49, /services/shopify-development 62, /pricing 52
- B2B lead buyer: homepage 46, /services/performance-marketing 57, /pricing 45
Weakest: Trust (8-10/25) everywhere. Fix order: B2B, clinic, D2C.

## Findings
See sxo.json for SXO-01..09 (severity, evidence, recommendation, effort, surface, verify_check). Headlines: Critical missing SEO/web/SMM pages and wrong-intent head-term targeting; High blog-listicle cannibalisation, unreadable homepage H1 and unsubstantiated proof, thin trust/local signals, no pricing comparison table; Medium Shopify/AI long-tail and /contact param duplicates.

## Limitations
No live SERP features/rank data; /pricing and service body text not available; GSC data historical; competitor claims unverified.

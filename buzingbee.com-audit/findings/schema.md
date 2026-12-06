# Schema findings

Score: 68/100 - Valid, well-structured sitewide graph and complete BlogPosting, but no blog breadcrumbs, no page-specific types on key pages, inconsistent areaServed and a stale schema.json.

## What works
- Valid JSON-LD with https context and @id graph linking
- BlogPosting has image, datePublished, publisher with logo, mainEntityOfPage
- Service pages have Service, BreadcrumbList
- Absolute URLs and ISO dates
- sameAs covers 4 profiles; address and hours present

## Findings

### [High] Blog posts lack BreadcrumbList
- Evidence: 31 BlogPosting pages carry BlogPosting+Organization+WebSite only; service pages have BreadcrumbList
- Recommendation: Add BreadcrumbList (Home > Blog > post title) to the graph in app/blog/[slug]/page.tsx, mirroring app/services/[slug]/page.tsx
- Effort: Low | Surface: Codebase/CMS
- Verify: Crawl a post; schema_types includes BreadcrumbList; Rich Results Test passes

### [Medium] BlogPosting dateModified equals datePublished; author is Organization only
- Evidence: app/blog/[slug]/page.tsx lines 234-243 use isoDate for both; author type Organization
- Recommendation: Use a real modified timestamp from the CMS if available; consider a named Person author with url only if real authors exist (TO CONFIRM)
- Effort: Medium | Surface: Codebase/CMS
- Verify: dateModified differs after an edit; author node validates

### [Medium] Inconsistent areaServed: org lists Dhanbad/Jharkhand/India, contactPoint and Service pages say Worldwide
- Evidence: layout.tsx contactPoint.areaServed Worldwide vs org areaServed; services/[slug]/page.tsx areaServed Worldwide
- Recommendation: Align to one verified service area; fix 01 drops contactPoint.areaServed pending confirmation
- Effort: Low | Surface: Codebase/CMS
- Verify: Graph shows one consistent area

### [Medium] Sitewide ProfessionalService on every page and heavy hasPart SiteNavigationElement list
- Evidence: Whole graph repeated on all 57 pages; hasPart nodes repeat WebPage entities with ids like /about#page that never match a real page-level node
- Recommendation: Keep the Organization/ProfessionalService once (homepage and/or all pages is acceptable); remove hasPart SiteNavigationElement list and emit page-specific WebPage/AboutPage/ContactPage nodes with matching @id (see 02 file)
- Effort: Low | Surface: Codebase/CMS
- Verify: Graph size drops; @id references resolve

### [Medium] Stale public/schema.json conflicts with live graph
- Evidence: Not referenced in code, served at /schema.json; type Organization only, differs in description, phone format (+91 73608 79787), @id suffix #webpage vs #page
- Recommendation: Delete public/schema.json or generate it from the same source as layout.tsx
- Effort: Low | Surface: Codebase/CMS
- Verify: /schema.json returns 404 or matches live graph

### [Low] /about, /contact, /pricing have no page-specific schema
- Evidence: crawl-summary: /about only Organization, ProfessionalService, WebSite; /contact and /pricing same
- Recommendation: Add AboutPage, ContactPage (fixes/02), and WebPage/BreadcrumbList for pricing; do not add Offer prices unless confirmed
- Effort: Low | Surface: Codebase/CMS
- Verify: schema_types shows the page type

### [Info] FAQPage on 3 service pages has no Google rich result
- Evidence: Google retired FAQ rich results for all sites (May 2026)
- Recommendation: Leave in place as harmless; no SERP benefit, AI/GEO benefit unconfirmed. Do not add elsewhere; use QAPage for real user Q&A
- Effort: Low | Surface: Codebase/CMS
- Verify: n/a

### [Info] Case study page has an article schema (case-studies/[slug]/page.tsx) not captured in crawl types
- Evidence: Code references articleSchema at line ~115
- Recommendation: Verify type emitted and add BreadcrumbList
- Effort: Low | Surface: Codebase/CMS
- Verify: Crawl case study page

## TO CONFIRM
- Founding date
- Founder/author names and profile URLs
- Aggregate rating / review counts
- Pricing/priceRange
- Geo coordinates
- Actual service area (Worldwide vs India)
- Real dateModified per post
- Google Business Profile URL / hasMap

Note: Blog BreadcrumbList template: Home (https://buzingbee.com/) > Blog (https://buzingbee.com/blog) > post title (articleUrl).

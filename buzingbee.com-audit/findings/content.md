# Content and on-page findings (2026-12-06)

## Note

Completed inline by the orchestrator after the content subagent stopped on a usage limit; its metadata CSV (37 rows) was kept and reviewed.

## Content Quality: 50/100

What works:
- Long-form blog guides (many 1,500-4,300 words) with clear H2/H3 structure
- One genuine, specific case study (healthcare creator Instagram 2K to 40K followers)
- Service pages explain deliverables in plain language and include FAQs
- About page names the real team: Rahul Kumar (Development Head), Ritik Modak (Business Strategy), Anshu Kumar (Marketing & Operations)
- content_quality.py lexical checks raised no filler or AI-pattern flags on sampled pages (markup included in the token count, so treat as indicative)

### 1. [High] No landing pages for core services or for Dhanbad
- Evidence: Only 3 service pages exist (Shopify, performance marketing, AI automation). There is no SEO, website development, social media marketing or Dhanbad page, although llms.txt and the schema knowsAbout list them as core services. Historical GSC: 'social media marketing' 879 impressions / 0 clicks, 'digital marketing agency in dhanbad' 201 impressions served by a blog guide. SXO: directories and city service pages win these SERPs.
- Fix: Create /services/seo (with AI SEO/GEO), /services/web-development (Rs 9,999 start from /pricing), /services/social-media-marketing (link the Instagram case study) and a Dhanbad hub page with real office, team, proof and FAQs. Link them from the nav, /services and related posts.
- Effort: High | Surface: Codebase/CMS
- Verify: Pages indexed in GSC; the target queries map to them in the Performance report within 60 days.

### 2. [High] Self-ranking 'best/top agency' listicles cannibalise each other
- Evidence: 11+ posts target 'best/top digital marketing agency' in Dhanbad, Jharkhand or India. 'Top 10 Digital Marketing Agencies in Dhanbad' lists '1. BuzingBee - Performance Marketing & Lead Generation Experts'. Self-ranked lists carry little trust with Google's reviews guidance or with AI answer engines and split signals across URLs.
- Fix: Apply the consolidation map in ACTION-PLAN.md (keep one guide per intent, 301 the rest). Add a clear disclosure ('BuzingBee is one of the agencies listed') and transparent criteria, or reframe as 'how to choose' buyer's guides. Point each guide at the new Dhanbad/service pages.
- Effort: Medium | Surface: Codebase/CMS
- Verify: After 301s, GSC shows one URL per intent; impressions for merged URLs move to the keeper.

### 3. [Medium] Thin commercial pages
- Evidence: Crawl word counts: /services/* about 326-343, /pricing 220, /portfolio 144, /contact 127. GSC (historical): /portfolio 129 impressions and /services 112 impressions, both 0 clicks.
- Fix: Add process, deliverables, timelines, INR price anchors, proof and FAQs to each service page and /pricing; turn /portfolio into project write-ups with the problem, work done and outcome.
- Effort: Medium | Surface: Codebase/CMS
- Verify: Crawl word_count 600+ on each commercial page; CTR rises in GSC for /services and /portfolio.

### 4. [Medium] Weak authorship signals (E-E-A-T)
- Evidence: Blog bylines read 'BuzingBee Team'; BlogPosting author is the Organization only. Named team members exist on /about but are not linked to any content.
- Fix: Add Person bylines with short author pages (role, experience, LinkedIn) and a 'reviewed by' line on strategy posts; reflect them in BlogPosting.author.
- Effort: Medium | Surface: Codebase/CMS
- Verify: Posts show a named author linking to an author page; schema author is a Person with url.

### 5. [Medium] Unsourced and conflicting proof figures
- Evidence: About shows 500+ projects, 200+ clients and 98% with no source; Instagram says 'Trusted by 283+ Clients'; homepage cards show '+248% Monthly Leads' and '+320% Growth' without attribution.
- Fix: Link each figure to a case study or explain how it is counted, or label the cards as illustrative; use one client count everywhere.
- Effort: Low | Surface: Codebase/CMS
- Verify: Every on-page figure links to evidence or is labelled; site and Instagram agree.

### 6. [Medium] Proof library is thin
- Evidence: One case study, published as a blog post; /case-studies has no published items (noindex); /portfolio 144 words. SXO persona scoring puts Trust at 8-10 of 25 on every page.
- Fix: Publish 3-5 case studies with client permission, verifiable metrics and the services used, on /case-studies, and link them from service pages.
- Effort: High | Surface: Codebase/CMS
- Verify: /case-studies is indexable with 3+ items; service pages link to them.

### 7. [Low] Off-topic trend posts dilute topical focus
- Evidence: /blog/is-instagram-down-today-causes-updates-how-to-fix-it and /blog/samay-raina-ka-comeback-ho-gaya-aapka-brand-abhi-bhi-loading-pe-hai-real-digital-marketing-strategy-2026 sit outside the agency's commercial topics.
- Fix: Check GSC: if they bring no qualified traffic, noindex or retire them (redirect to /blog); otherwise tie them clearly to a service.
- Effort: Low | Surface: Codebase/CMS
- Verify: GSC shows the decision applied; no new off-topic posts in the editorial plan.

### 8. [Low] Public visitor counter shows very low numbers
- Evidence: Blog bylines render the CMS unique-visitor count (app/blog/[slug]/page.tsx:171-176): '3 unique visitors' on /blog/ai-digital-marketing-india-2026-delhi-ncr, '9 unique visitors' on another post.
- Fix: Remove the counter or render it only above a threshold (snippet in fixes/05).
- Effort: Low | Surface: Codebase/CMS
- Verify: Post bylines no longer show small visitor counts.


## On-Page SEO: 60/100

What works:
- Every page has a title and description; no duplicates outside the canonicalised /contact variants
- Exactly one H1 per page; breadcrumbs shown on service pages
- 0 of 415 images missing alt text
- Every crawled page is reachable through internal links (0 orphans)

### 1. [High] Keyword-stuffed and overlong titles
- Evidence: Titles of 470 characters (/blog/top-10-best-real-estate-marketing-agencies-in-dhanbad-2026) and 381 characters (/blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses) list 8+ keyword variants. 24 of 56 crawled pages have titles over 60 characters.
- Fix: Apply fixes/04-titles-and-descriptions.csv (37 rows, titles at most 60 characters) and add CMS validation for seoTitle length.
- Effort: Low | Surface: Codebase/CMS
- Verify: Re-crawl: no title over 65 characters.

### 2. [Medium] Overlong meta descriptions on blog posts
- Evidence: 20+ posts have descriptions of 170-271 characters (for example 271 on the Jharkhand AI post, 235 on the human vs AI content post).
- Fix: Use the CSV descriptions (140-160 characters) and validate length in the CMS.
- Effort: Low | Surface: Codebase/CMS
- Verify: Re-crawl: desc_len at most 160 everywhere.

### 3. [Medium] Homepage H1 is a rotating word list
- Evidence: app/page.tsx:227-237 places the Highlighter and RollingWord inside the H1; crawlers read 'Grow Your Business withPerformance Marketing, SEO, Google Ads, Meta Ads, Social Media, Websites, Mobile Apps, E-commerce' (no space after 'with', no location).
- Fix: Use a static descriptive H1 and move the animation outside it (snippet in fixes/05, section 1). No hidden-text variant.
- Effort: Low | Surface: Codebase/CMS
- Verify: View source: the H1 text reads as one sentence; crawl h1 matches it.

### 4. [Medium] Subpages lose og:site_name and og:locale
- Evidence: Checked /about, /services, /services/ai-automation, /pricing, /privacy-policy and a blog post: none emits og:site_name or og:locale, because each page's openGraph object replaces the root one from app/layout.tsx (Next.js metadata merges shallowly).
- Fix: Export shared Open Graph defaults (siteName, locale, default image) from lib/seo.ts and spread them into every page's openGraph.
- Effort: Low | Surface: Codebase/CMS
- Verify: curl a subpage: og:site_name=BuzingBee and og:locale=en_US present.

### 5. [Low] Homepage carries little crawlable explanatory text
- Evidence: render_page main-content extraction found 655 characters; the homepage has only 3 H2s. Most sections are visual.
- Fix: Add the answer block from fixes/05 under the H1 and give each section a descriptive H2 with one or two sentences of text.
- Effort: Low | Surface: Codebase/CMS
- Verify: Main-content extraction returns 1,500+ characters; H2s describe each section.


## Metadata rewrites

37 rows in findings/content-metadata.csv, copied to fixes/04-titles-and-descriptions.csv.

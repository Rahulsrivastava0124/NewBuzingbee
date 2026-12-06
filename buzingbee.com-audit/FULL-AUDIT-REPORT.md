# BuzingBee SEO Audit: buzingbee.com

Audit date: 2026-12-06 | 30-day recheck: 2027-01-05 | Business type: local service agency (hybrid). The office is in Dhanbad, Jharkhand, and the agency serves clients across India.

## Executive verdict

**SEO Health Score: 64 / 100.**

The technical base is sound:
- Pages are server-rendered.
- All 57 crawled URLs return 200.
- Canonicals are clean and HTTPS is valid.
- AI crawlers are allowed in.

The site loses ground on three things: who BuzingBee is, where it is, and what it sells:

1. **Search engines and AI assistants do not recognise BuzingBee as a local business.**
   - BuzingBee appeared in 0 of 6 grounding queries.
   - No Google Business Profile or directory listing could be found.
   - LinkedIn, the Terms page and the contact-page map all point to Kolkata, while the site says Dhanbad.
2. **The pages that should win commercial searches do not exist.**
   - There are no SEO, web development, social media or Dhanbad landing pages.
   - The 3 service pages that do exist are about 330 words each.
   - Historical GSC shows "social media marketing" with 879 impressions and 0 clicks.
   - "digital marketing agency in dhanbad" (201 impressions, position 3.8) is answered by a blog post.
3. **The blog works against trust.**
   - More than 11 self-ranking "best/top agency" posts compete with one another. One ranks BuzingBee #1 in its own top-10 list.
   - Two titles are stuffed to 381 and 470 characters.
   - Proof figures have no source.
   - A public counter shows "3 unique visitors".

**Biggest single lever:** build the local entity. That means:
- a verified GBP,
- identical NAP on LinkedIn and the directories,
- a real Dhanbad page,
- the correct map pin.

Most other gains depend on this.

## Coverage and data limitations

| Area | Status | Source |
|---|---|---|
| Crawl | Complete: 57 URLs (47 HTML pages); sitemap 48 URLs | crawl_site.py, sitemap_discovery.py |
| Rendering | Server HTML, not an SPA; 1 valid JSON-LD graph on the homepage | render_page.py |
| Search performance | Historical only: owner GSC export, 17 Aug-16 Nov 2026 (84 clicks, 4,740 impressions, CTR 1.77%, avg position 7.1) | Repo document; no live API access |
| Core Web Vitals | Lab only: one Playwright run (Pixel 5, throttled). PSI returned HTTP 429 without a key, Lighthouse timed out, and no CrUX key was available | Playwright |
| Keyword volume and difficulty | Not measured; no paid tool. Autocomplete was not used, at the owner's request | WebSearch spot checks |
| AI visibility | Search & Entity Grounding Check (WebSearch Proxy): 6 queries. This is not a live assistant scrape | WebSearch |
| Backlinks | Insufficient data (in Common Crawl, below ranking threshold). Domain created 2024-07-12 | Common Crawl, WHOIS |
| Local / GBP | Free tier only. GBP, JustDial, X and Facebook could not be verified | WebSearch, WebFetch |
| Code | Read-only review of the Next.js repo, used to confirm the causes | Source |

Specialists:
- The content and visual specialists stopped on a usage limit. The orchestrator finished their work from the saved CSV, the crawl and the screenshots.
- The technical specialist flagged "no certificate for www". That was a false positive (www has its own Let's Encrypt certificate, valid to 2027-02-05), so it is not scored.

## Weighted score breakdown

| Category | Score | Weight | Weighted |
|---|---|---|---|
| Technical SEO | 80 | 22% | 17.6 |
| Content Quality | 50 | 23% | 11.5 |
| On-Page SEO | 60 | 20% | 12.0 |
| Schema / Structured Data | 68 | 10% | 6.8 |
| Performance (CWV, lab) | 68 | 10% | 6.8 |
| AI Search Readiness | 55 | 10% | 5.5 |
| Images | 70 | 5% | 3.5 |
| **Total** | | | **63.7, rounded to 64** |

Supplementary scores (not weighted):
- Local SEO: 31
- SXO gap: 41
- Citability: 52
- Contact-page agent UX: 82

## Keyword opportunities

Positions are historical GSC averages. "n/m" means not measured. Search volume is unmeasured for every row.

| Keyword | Intent | Opportunity | GSC pos. | Target | Action |
|---|---|---|---|---|---|
| digital marketing agency in dhanbad | Commercial | High | 3.81 | New Dhanbad page | Location page with service, proof, NAP, FAQ |
| Dhanbad digital marketing | Commercial | High | 35.25 | New Dhanbad page | Title/H1 variant on the same page |
| social media marketing | Commercial | High | 3.80 | New /services/social-media-marketing | Packages plus the Instagram case study |
| seo services in dhanbad | Commercial | High | n/m | New /services/seo | Include AI SEO / GEO section |
| ai seo company in dhanbad | Commercial | High | n/m | New /services/seo | Section on the SEO page |
| website development company in dhanbad | Commercial | High | n/m | New /services/web-development | Rs 9,999 start, scope table, portfolio |
| website design price in dhanbad | Transactional | High | n/m | /pricing | Cost explainer |
| digital marketing cost in india | Commercial | High | n/m | /pricing | INR pricing guide plus FAQ |
| buzingbee | Navigational | High | 5.39 | / | GBP, sameAs, consistent name |
| how to get recommended by google ai overviews | Informational | High | n/m | /blog/get-business-recommended-by-google-ai | Merge duplicate guide into it |
| best digital marketing agency in dhanbad | Commercial | High | n/m | Dhanbad guide | Keep one guide, 301 the top-10 post |
| digital marketing agency | Commercial | Medium | 2.54 | / | Internal anchors; no new listicles |
| compare Google Ads vs Facebook Ads | Info/Commercial | Medium | 6.28 | Existing comparison post | Add India CPL/CPC ranges and a decision table |
| best digital marketing company in jharkhand | Commercial | Medium | n/m | Jharkhand guide | Consolidate 3 posts |
| shopify development agency india | Commercial | Medium | n/m | /services/shopify-development | INR pricing, store examples |
| whatsapp chatbot for business india | Commercial | Medium | n/m | /services/ai-automation | WhatsApp automation playbook |
| ai automation agency india | Commercial | Medium | n/m | /services/ai-automation | Use cases, demos |
| facebook ads agency for doctors | Commercial | Medium | n/m | Doctors post | Ad-policy notes plus case study |
| real estate marketing agency in dhanbad | Commercial | Medium | n/m | Real-estate post | Reframe as a lead-gen guide |
| top 10 digital marketing agencies in india | Commercial | Low | n/m | India guide | Retitle as an honest buyer's guide |
| digital marketing | Informational | Low | 3.80 | /services | Hub topic only |
| graphic design | Commercial | Low | 4.60 | n/a | Only if it is a sold service |

### Questions to answer (question mining; the live PAA box was not visible)

| Question | Stage | Answered? | Target |
|---|---|---|---|
| Which is the best digital marketing agency in Dhanbad? | BOFU | No | Dhanbad guide |
| How much does a website cost in Dhanbad? | BOFU | No | /pricing |
| How much does a digital marketing agency charge in Dhanbad / India? | MOFU | No | /pricing |
| What is cost per lead on Facebook Ads in India? | MOFU | No | Facebook leads guide |
| How does WhatsApp chatbot automation work for small businesses? | MOFU | No | /services/ai-automation |
| Is the WhatsApp Business API legal, and what does it cost in India? | MOFU | No | /services/ai-automation |
| How much does a Shopify store cost in India? | MOFU | No | /services/shopify-development |
| What is GEO / AEO, and how does it differ from SEO? | TOFU | No | AI Overviews guide |
| Do small businesses in Dhanbad need SEO? | TOFU | No | /services/seo (new) |
| Facebook Ads vs Google Ads for lead generation? | MOFU | Yes | Comparison post |
| How do I appear in Google AI Overviews? | TOFU | Yes | AI Overviews guide |
| How can doctors get more patients with ads? | TOFU | Yes | Doctors post |
| How to choose an agency / mistakes to avoid? | MOFU | Yes | Mistakes post |

## Competitor snapshot and content gaps

**How competitors were chosen:** organic results that recurred in WebSearch spot checks for Dhanbad agency, SEO and web development queries on 2026-12-06. They are not rank-tracked, and their reviews were not verified.

| Dimension | BuzingBee | OwlClaw Technologies | Mayank Digital Labs | Webnoodle / Masterji Pix (IndiaMART) |
|---|---|---|---|---|
| Service pages | 3; no SEO, social, web or app page | One per service | Blog-led | One listing per service |
| Dhanbad page | None (blog posts only) | Location hub plus service x city pages | Blog post | Marketplace city pages |
| Industry pages | 2 listicles | 5 Dhanbad industry pages | Coal/PSU vendors, coaching | Generic |
| Proof | 1 case study; /portfolio 144 words | Not verified | Not verified | Testimonials page |
| Pricing | Rs 9,999 website start | Not observed | Not observed | Prices in listings (seller-stated) |
| Third-party presence | Not found | Not verified | Not verified | IndiaMART, ThreeBestRated |

**Content gaps, by priority:**

| P | Gap | Why it matters |
|---|---|---|
| P1 | Dhanbad location page | The top commercial GSC query is answered by a blog post |
| P1 | SEO / AI SEO / GEO service page | A core offering with no URL |
| P1 | Social media marketing page | 879 impressions, 0 clicks |
| P1 | Web and app development pages | The Rs 9,999 hook has no landing page |
| P1 | Case-study library | /portfolio has 129 impressions and 0 clicks |
| P2 | Pricing explainer (INR) | Directories show competitor prices |
| P2 | WhatsApp automation guide | The service exists, but no content supports it |
| P2 | Dhanbad industry pages | Competitors segment Dhanbad by industry |
| P2 | India CPL benchmarks | Adds information the generic SERP lacks |
| P3 | Prune off-topic posts | Dilutes topical focus |

## AI search and agentic readiness

| Check | Result |
|---|---|
| AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot) | Allowed; HTTP 200 |
| llms.txt | Present. Does not mention Dhanbad. llms-full.txt returns 404 |
| Content-Signal | Absent |
| Citability | 52/100 |
| Agentic Browsing fraction | Not measured (PSI HTTP 429). Contact-page agent-UX heuristic: 82/100 |
| Contact form | Fields have placeholders only; 3 inputs have no accessible name |

### Search & Entity Grounding Check (WebSearch Proxy)

Tested 2026-12-06; recheck 2027-01-05. This is a point-in-time, directional snapshot. Answers from LLMs vary by model, session and location.

| Query | Type | BuzingBee appeared | buzingbee.com cited |
|---|---|---|---|
| BuzingBee | Brand | No | No |
| BuzingBee Dhanbad reviews | Brand | No | No |
| best digital marketing agency in Dhanbad | Category | No | No |
| SEO company in Dhanbad | Category | No | No |
| AI automation agency Jharkhand | Use case | No | No |
| BuzingBee + JustDial / Clutch / GoodFirms / IndiaMART | Directory | No | No |

The brand query resolved to an unrelated "Buzzing Bee" brand and to a toy.

### Off-site entity consistency

| Platform | Links to site | Name | Facts |
|---|---|---|---|
| LinkedIn | Yes | BuzingBee | **Conflict:** Kolkata, West Bengal 700091 |
| Instagram | Yes | "BuzingBee Marketing Agency" | **Conflict:** "Trusted by 283+ Clients"; the site says 200+ |
| X | Not verifiable | Not verifiable | Not verifiable |
| Facebook | Not verifiable | "Buzing Bee" | Not verifiable |
| Google Business Profile | Not found | n/a | Owner to confirm |
| JustDial / IndiaMART / Clutch / GoodFirms | Not found | n/a | Absent |

Other contradictions:
- The Terms page names Kolkata courts.
- The contact-page map uses Kolkata coordinates.
- llms.txt says "in India", while the schema says Dhanbad.
- The schema alternateName "Buzzing Bee Dhanbad" collides with a beekeeping brand.

## Top 5 copy-paste fixes

Every fix is in `fixes/`. Read `fixes/README.md` first: it lists 9 TO CONFIRM decisions.

1. **Contact map pin** (`app/contact/page.tsx:347-350`). Replace the Kolkata "Map placeholder" with:
   ```tsx
   <iframe title="BuzingBee office on Google Maps: 01, Bank Rd, Bank More, Dhanbad"
     src="https://www.google.com/maps?q=BuzingBee%2C%2001%2C%20Bank%20Rd%2C%20Bank%20More%2C%20Dhanbad%2C%20Jharkhand%20826007&output=embed"
     loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-full w-full border-0" />
   ```
2. **Stuffed titles.** `fixes/04-titles-and-descriptions.csv` has 37 rows: titles of 60 characters or fewer, and descriptions of 140-160 characters. Start with the 470-character real-estate title and the 381-character Jharkhand title.
3. **Static homepage H1** (`app/page.tsx:227-237`). Use "Grow Your Business with Digital Marketing, SEO & AI Automation", put a "Digital marketing agency in Dhanbad, Jharkhand" eyebrow above it, and move the rolling word outside the H1. The snippet is in `fixes/05`, section 1.
4. **Security headers** (`next.config.js`):
   ```js
   poweredByHeader: false,
   // in headers(): add to the existing HSTS entry
   { key: "X-Content-Type-Options", value: "nosniff" },
   { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
   { key: "X-Frame-Options", value: "SAMEORIGIN" },
   { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
   ```
5. **Sitewide schema cleanup.** `fixes/01-organization-schema.jsonld` replaces the `app/layout.tsx` graph. It:
   - removes "Worldwide" from areaServed;
   - removes the unresolved hasPart list;
   - removes the "Buzzing Bee Dhanbad" alternateName.

   Also delete `public/schema.json`. `fixes/02` adds ContactPage and BreadcrumbList to /contact.

## Category findings

### Technical SEO: 80

**What works:**
- TLS 1.3 with valid certificates on both apex and www.
- One-hop HTTPS redirect.
- Valid robots.txt and sitemap.
- 0 broken links, 0 orphan pages, self-canonicals throughout.
- Server-rendered HTML, and a real 404 status.

| Severity | Finding | Fix |
|---|---|---|
| Medium | The sitemap lists a URL that 308-redirects (top-ai Jharkhand post), and the CMS still publishes both slugs | Unpublish the old post; add the redirect guard in `scripts/generate-sitemap.mjs` |
| Medium | The sitemap is built only at build time. If the API fails, it silently ships without posts. 16/17 static routes have no lastmod | Fail the build on API error or 0 posts; rebuild on publish; add lastmod |
| Low | Only HSTS is set (no includeSubDomains). X-Powered-By is exposed | Headers plus `poweredByHeader:false` |
| Low | 10 `/contact?param` URLs are crawlable (canonicalised) | Pass the selection via state or a fragment |
| Low | http://www takes two hops | Single host rule |
| Low | The 404 page has two robots meta tags | Override metadata in not-found |
| Info | `s-maxage=31536000` on HTML | Confirm revalidate on CMS publish |
| Info | No IndexNow | Optional key and publish ping |

### Content Quality: 50

**What works:**
- Long, structured guides.
- One specific case study (2K to 40K Instagram followers).
- A named team on /about.
- No filler flags.

| Severity | Finding | Fix |
|---|---|---|
| High | No SEO, web development, social media or Dhanbad pages | Create four pages (see gaps) |
| High | More than 11 self-ranking "best/top agency" posts cannibalise each other | Consolidation map in ACTION-PLAN; add disclosure or reframe |
| Medium | Thin commercial pages: services about 330 words, /pricing 220, /portfolio 144, /contact 127 | Add process, pricing, proof and FAQ |
| Medium | Only one case study; /case-studies is empty | 3-5 permitted case studies |
| Medium | Bylines read "BuzingBee Team"; the author is the Organization | Person authors and author pages |
| Low | Unsourced or conflicting figures (500+/200+/98% vs 283+; +248%/+320% cards) | Source them or label them |
| Low | Off-topic posts (Instagram-down, Samay Raina) | Retire or reframe after a GSC check |
| Low | Public "3 unique visitors" counter | Threshold or remove |

### On-Page SEO: 60

**What works:**
- Every page has a title, a description and exactly one H1.
- 0 of 415 images are missing alt text.

| Severity | Finding | Fix |
|---|---|---|
| High | Titles of 470 and 381 characters; 24/56 titles over 60 characters | `fixes/04` and CMS length validation |
| Medium | More than 20 descriptions of 170-271 characters | `fixes/04` |
| Medium | The H1 is a rotating list ("withPerformance Marketing, SEO, ...") | Static H1 |
| Medium | Subpages lose og:site_name and og:locale (shallow metadata merge) | Shared OG defaults helper |
| Low | Homepage: 655 characters of main text, 3 H2s | Answer block and descriptive H2s |

### Schema: 68

**What works:**
- Valid @graph.
- BlogPosting on all 31 posts.
- Service, FAQ and Breadcrumb markup on the service pages.
- Address, hours and sameAs in the graph.

| Severity | Finding | Fix |
|---|---|---|
| Medium | No BreadcrumbList on blog posts | Mirror the service-page pattern |
| Medium | dateModified equals datePublished; Organization is the author | CMS modified date; Person author |
| Medium | areaServed is "Worldwide" in contactPoint and Service vs Dhanbad / Jharkhand / India | One verified area |
| Medium | A stale `/schema.json` conflicts with the live graph | Delete it |
| Low | hasPart @ids are unresolved; no AboutPage or ContactPage | `fixes/01`, `fixes/02` |
| Low | No geo, hasMap or GBP sameAs | After GBP verification |
| Info | FAQPage gives no rich result (restricted to government and health sites since Aug 2023) | Keep, but do not expand |

### Performance (lab): 68

**What works:**
- TTFB 151-335 ms.
- Edge-cached HTML.
- HTTP/3.
- Immutable hashed assets.
- No third-party tags.

| Severity | Finding | Fix |
|---|---|---|
| High | About 550 KB gzip of JS on every page (three.js, gsap, framer-motion and motion). Homepage TBT 5.8 s (INP risk) | `next/dynamic` for the heavy sections; one animation library |
| Medium | Homepage CLS 0.093; 12/34 images without dimensions; first image lazy-loaded | Dimensions; eager-load the first image |
| Medium | 5 OTF fonts, with preload disabled | Subset WOFF2; preload weights 400 and 600 |
| Medium | Homepage HTML is 279 KB | Trim the RSC payload |
| Low | Logo `max-age=0`; analytics beacon fires on load | Cache rule; beacon on idle |
| Info | No field data | Google API key, then PSI and CrUX |

Lab results (Pixel 5 profile, single run):

| Page | LCP | TBT | CLS |
|---|---|---|---|
| Home | 2.12 s | 5.8 s | 0.093 |
| Blog | 1.04 s | 1.1 s | n/a |
| Shopify service | 1.0 s | 1.1 s | n/a |

### AI Search Readiness: 55

| Severity | Finding | Fix |
|---|---|---|
| High | The brand is not recognised (0/6 queries) | GBP, directories, one name |
| High | Kolkata vs Dhanbad conflict (LinkedIn, Terms, map) | Decide, then align everywhere |
| Medium | Low citability: thin homepage, templated service openers | Answer blocks (`fixes/05`) |
| Medium | The contact form has no labels | `fixes/05`, section 7 |
| Low | llms.txt does not mention Dhanbad; no Content-Signal | `fixes/03` |
| Info | Agentic fraction not measured | Rerun with an API key |

### Images: 70

**What works:**
- 415 images, all with alt text.
- WebP logo.
- 1200x630 OG image.

| Severity | Finding | Fix |
|---|---|---|
| Medium | Blog images come from an `r2.dev` development URL with no Cache-Control; one cover is a 1.67 MB PNG | Custom domain, long cache, WebP/AVIF under 200 KB |
| Medium | Team and lanyard images are 100-288 KB | next/image with AVIF/WebP |
| Low | Missing dimensions (homepage SVGs, blog images) | width/height |

### Supplementary

**Local (31):**
- The GBP could not be verified.
- NAP is consistent on the site but conflicts off-site.
- No location pages.
- No reviews or testimonials on the site.
- Citations not found.

**Backlinks: insufficient data.**
- The domain is young (created 2024-07-12).
- It is in Common Crawl, below the ranking threshold.
- No Moz or Bing credentials were available.

**SXO (41):**
- Directories and city service pages win the commercial SERPs.
- Persona scores, with Trust the weakest everywhere (8-10/25):

| Persona | Scores |
|---|---|
| Clinic owner | 53 / 48 / 50 |
| D2C brand | 49 / 62 / 52 |
| B2B | 46 / 57 / 45 |

**Visual and mobile:**
- analyze_visual: the H1 and CTA are visible, there is no horizontal scroll, touch targets pass, and the base font is 16 px.
- The hero names no city, audience or proof.
- On mobile, "Explore Services" is hidden, so the only above-the-fold CTA is the popup.
- The WhatsApp button overlaps the "+320%" card.
- The offer countdown ends 2026-12-06 (a fixed deadline, so update the copy).

Screenshots are in `screenshots/`.

## Files

- `ACTION-PLAN.md`: prioritised plan and 30-day recheck.
- `audit-data.json`: validated envelope (PASS).
- `findings/`: per-specialist evidence.
- `fixes/`: Fix Kit 01-05 and README.
- `raw/`: crawl, sitemap, robots, llms.txt, homepage render.
- `screenshots/`: desktop and mobile captures.

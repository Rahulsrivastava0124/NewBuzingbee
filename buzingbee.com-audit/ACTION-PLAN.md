# BuzingBee SEO Action Plan

Based on the 2026-12-06 audit (score 64/100). The fix files are in `fixes/`. Decisions marked TO CONFIRM are in `fixes/README.md`.

**Surface** says where each change happens:
- **Codebase/CMS**: the Next.js repo or the api.buzingbee.com CMS.
- **Off-Site Accounts**: profiles and listings.
- **Hosting/DNS**: proxy, CDN, buckets.

## Quick wins (days 1-7)

### QW1. Pin the contact map to Dhanbad
- **Priority:** High
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:** replace the Kolkata "Map placeholder" iframe in `app/contact/page.tsx:347-350` with the snippet in `fixes/05`, section 6.
- **Unblocks:** NAP consistency and local trust.
- **Depends on:** TO CONFIRM 1 (address).
- **Verify:** the /contact map shows Bank More, Dhanbad.
- **Falsify:** the pin is still in Kolkata.
- **Leading indicator:** "Get directions" clicks.

### QW2. Settle the location everywhere off-site
- **Priority:** High
- **Surface:** Off-Site Accounts
- **Effort:** Low
- **Change:**
  - Correct the LinkedIn location (Kolkata 700091 to Dhanbad 826007), unless Kolkata is a registered office.
  - Rename the Instagram profile "BuzingBee" and use one client count.
  - Paste the shared bio from `fixes/05`, section 10.
- **Unblocks:** entity recognition.
- **Depends on:** TO CONFIRM 1 and 4.
- **Verify:** LinkedIn, Instagram and the site show the same name, address and number.
- **Leading indicator:** the brand query surfaces the official profiles at the recheck.

### QW3. Claim or verify the Google Business Profile
- **Priority:** High
- **Surface:** Off-Site Accounts
- **Effort:** Low to start; verification can take days.
- **Change:** set the name to "BuzingBee", the site's address, phone and hours, and the category "Internet marketing service".
- **Unblocks:** QW1 final embed, schema `geo`/`hasMap`/`sameAs`, and the review program.
- **Verify:** the profile is live and verified; the "BuzingBee Dhanbad" search shows it.
- **Leading indicator:** GBP views and calls.

### QW4. Apply the 37 title and description rewrites
- **Priority:** High
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:** apply `fixes/04-titles-and-descriptions.csv`, placing each row as described in the fixes README. Start with the 470-character and 381-character titles. Add CMS length validation.
- **Verify:** a re-crawl shows no title over 65 characters and no description over 160.
- **Leading indicator:** GSC CTR on the rewritten URLs over 4 weeks.

### QW5. Remove the duplicate post from the sitemap
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:**
  - Unpublish `top-ai-digital-marketing-agency-in-jharkhand-...-2026` in the CMS (keep its redirect).
  - Add the redirect-source guard and the API-failure guard to `scripts/generate-sitemap.mjs`.
- **Verify:** every sitemap URL returns 200 with no redirect.
- **Falsify:** a build with a failing API still emits a sitemap without blog posts.

### QW6. Static homepage H1 and a visible mobile services link
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:** `fixes/05`, sections 1-2. In `app/page.tsx:251`, show "Explore Services" on mobile.
- **Verify:** the crawled H1 reads as one sentence, and the mobile screenshot shows a link to /services.
- **Leading indicator:** clicks to /services from the homepage.

### QW7. Contact form labels and the visitor counter
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:**
  - Add labels to every form field (`fixes/05`, section 7).
  - Show the visitor counter only at 500+ views, or remove it (`fixes/05`, section 8).
- **Verify:** the accessibility tree names every field, and no small view counts appear.
- **Leading indicator:** form completion rate.

### QW8. Security headers and Open Graph defaults
- **Priority:** Low
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:**
  - Add the headers and `poweredByHeader:false` in `next.config.js`.
  - Create a shared OG defaults helper with siteName "BuzingBee" and locale "en_US", and spread it into every page's openGraph.
- **Verify:** `transport_check.py` shows the headers; a subpage has `og:site_name`.

### QW9. Schema cleanup and blog breadcrumbs
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Low
- **Change:**
  - Apply `fixes/01` and `fixes/02`.
  - Delete `public/schema.json`.
  - Add BreadcrumbList to `app/blog/[slug]/page.tsx`.
- **Depends on:** TO CONFIRM 3 (service area).
- **Verify:** the Rich Results Test shows 0 errors on /, a post and /contact.

## Strategic investments (weeks 2-8)

### S1. Four new commercial pages (weeks 2-3)
- **Priority:** High
- **Surface:** Codebase/CMS
- **Effort:** High
- **Change:** create:
  - `/services/seo` (with an AI SEO / GEO section);
  - `/services/web-development` (Rs 9,999 start);
  - `/services/social-media-marketing` (with the Instagram case study);
  - a Dhanbad hub page.

  Each needs real office details, process, pricing anchors, proof and FAQs. Link them from the nav, /services, and the related posts.
- **Unblocks:** S2 and S3.
- **Depends on:** QW2 and QW3 for the NAP.
- **Verify:** pages indexed in GSC, with the target queries mapping to them.
- **Falsify:** after 60 days, "digital marketing agency in dhanbad" still lands on the blog guide.
- **Leading indicator:** impressions on the new URLs.

### S2. Expand the existing commercial pages (weeks 2-3)
- **Priority:** High
- **Surface:** Codebase/CMS
- **Effort:** Medium
- **Change:** bring the three service pages, /pricing and /portfolio to 600+ words, with process, deliverables, timelines, INR anchors, proof and FAQs. Replace the templated service openers (`fixes/05`, section 4).
- **Verify:** crawl word_count is 600 or more.
- **Leading indicator:** CTR on /services and /portfolio (currently 0 clicks).

### S3. Consolidate cannibalising posts (weeks 2-3)
- **Priority:** High
- **Surface:** Codebase/CMS
- **Effort:** Medium
- **Change:** merge each "from" URL's unique content into the keeper, 301 the "from" URL straight to the keeper, and update internal links.

| Group | Keep | 301 from |
|---|---|---|
| Dhanbad agency | /blog/best-digital-marketing-agency-in-dhanbad-how-to-choose-the-right-one-2026-guide | /blog/top-10-digital-marketing-agencies-in-dhanbad-2026-best-companies-for-business-growth |
| Jharkhand agency | /blog/best-digital-marketing-agency-in-jharkhand-why-buzingbee-stands-out-in-2026 | /blog/best-ai-digital-marketing-agency-in-jharkhand-complete-guide-for-businesses, and the existing top-ai-...-2026 redirect re-pointed straight to the keeper (no chain) |
| India agency | /blog/10-best-digital-marketing-agencies-in-india-2026-top-agencies-ranked (retitle as a buyer's guide) | /blog/best-digital-marketing-agency-in-india-2026-a-complete-guide-to-choosing-the-right-partner |
| Google AI visibility | /blog/get-business-recommended-by-google-ai | /blog/how-to-rank-your-business-on-google-ai-overviews-in-2026 |
| AI agency narrative | /blog/why-businesses-are-switching-to-ai-marketing-agencies-in-2026 | Retarget the promo post and the Delhi NCR post (fold in, or keep as distinct informational posts) |
| Meta lead gen | /blog/how-to-generate-100-leads-using-facebook-ads-step-by-step-guide-for-businesses-in-2026 | Retarget the "best Facebook ads company" post as a proof page |

On the remaining listicles, add a disclosure that BuzingBee is one of the agencies listed, and state the criteria.

- **Verify:** GSC shows one URL per intent.
- **Falsify:** merged URLs still collect impressions after 8 weeks.

### S4. Authorship and proof (weeks 2-8)
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Medium
- **Change:**
  - Person bylines and author pages, with a Person author in the schema.
  - Real `dateModified`.
  - Publish 3-5 case studies on /case-studies, with client permission.
  - Source every on-page figure.
- **Depends on:** TO CONFIRM 4, 5, 7 and 8.
- **Verify:** /case-studies is indexable with 3+ items; posts show named authors.

### S5. JavaScript, fonts and media (weeks 2-4)
- **Priority:** High
- **Surface:** Codebase/CMS and Hosting/DNS
- **Effort:** Medium
- **Change:**
  - Load three.js (Team/Lanyard), CanvasRevealEffect, gsap and rough-notation with `next/dynamic`.
  - Keep one of framer-motion and motion.
  - Subset WOFF2 fonts, preloading weights 400 and 600.
  - Image dimensions.
  - Long cache for public assets.
  - An R2 custom domain (for example media.buzingbee.com) with long caching, and covers as WebP/AVIF under 200 KB.
- **Verify:**
  - Lab TBT under 300 ms on mobile.
  - First-load JS under 200 KB gzip.
  - CLS under 0.05.
  - Covers served from the custom domain.
- **Leading indicator:** INP "good" once CrUX has data.

### S6. Citations and reviews (month 2)
- **Priority:** High
- **Surface:** Off-Site Accounts
- **Effort:** Medium
- **Change:**
  - List on Bing Places, Apple Business Connect, JustDial, Sulekha, IndiaMART, GoodFirms and Clutch, with NAP matching character for character.
  - Add each URL to `sameAs`.
  - Start a review-request flow after each project.
- **Depends on:** QW2 and QW3.
- **Verify:** the brand plus directory query finds the listings.
- **Leading indicator:** review count, and brand impressions in GSC.

### S7. Information-gain content (month 2)
- **Priority:** Medium
- **Surface:** Codebase/CMS
- **Effort:** Medium
- **Change:**
  - India CPL benchmarks (Meta vs Google), using the agency's own campaign ranges.
  - "Website cost in Dhanbad" explainer.
  - WhatsApp automation playbook.
  - Dhanbad industry pages (coal vendors, coaching, healthcare, real estate).
  - Retire or reframe the off-topic posts after a GSC check.
- **Verify:** each piece answers a question from the report's question table.

### S8. Measurement (ongoing, start in week 1)
- **Priority:** Medium
- **Surface:** Off-Site Accounts
- **Effort:** Low
- **Change:**
  - Connect live GSC and Bing Webmaster Tools.
  - Add a Google API key so PSI, CrUX and Agentic Browsing can run.
  - Optionally, IndexNow on CMS publish.
  - Capture a drift baseline after the quick wins ship.
- **Verify:** `google_auth.py --check` passes, and PSI returns data.

## 30-day recheck protocol (2027-01-05)

1. Re-run the 6 Search & Entity Grounding Check queries (BuzingBee; BuzingBee Dhanbad reviews; best digital marketing agency in Dhanbad; SEO company in Dhanbad; AI automation agency Jharkhand; brand + directory). Record "appeared" and "cited".
2. Run `crawl_site.py`. Pass when:
   - no title is over 65 characters;
   - no description is over 160;
   - no sitemap URL redirects;
   - the H1 is static.
3. Run `transport_check.py`. Pass when the security headers are present and there is no X-Powered-By.
4. Run the Rich Results Test on /, one post, one service page and /contact. Pass at 0 errors, with BreadcrumbList on posts.
5. Pull 28 days of live GSC data and compare with the historical baseline (84 clicks, 4,740 impressions, CTR 1.77%, position 7.1). Watch "digital marketing agency in dhanbad", "social media marketing" and the new service URLs.
6. Run PSI and CrUX (with the API key): homepage INP and CLS, and the Agentic Browsing fraction.
7. Off-site: LinkedIn, Instagram, the GBP and every new listing show the same name, address and phone.
8. Re-score. The target is 75 or more, once the quick wins plus S1-S3 have shipped.

# Local SEO findings (free tier: no DataForSEO/seo-maps, no GBP login)

Business type: hybrid (Dhanbad office + service area). Score: 31/100 (GBP 3/25, Reviews 2/20, On-page 9/20, NAP 8/15, Schema 6/10, Links 3/10). Proximity (about 55% of ranking variance) is outside our control.

## NAP source comparison
| Source | Value |
|---|---|
| site_footer_contact_legal_schema | 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007 | +91 7360879787 |
| linkedin | Kolkata, West Bangal 700091 |
| terms_jurisdiction | Kolkata courts |
| contact_map_embed | Kolkata coordinates |
| facebook | name only |
| justdial | not verifiable (fetch blocked) |
| google_maps_gbp | not verifiable (fetch blocked) |

## Findings

### 1. [Critical] Contact-page map embed points to Kolkata, not Dhanbad
- Evidence: app/contact/page.tsx:350 iframe pb= has !2d88.3629!3d22.5726 (Kolkata); no place ID (0x0:0x0), placeholder timestamp 1234567890, commented 'Map placeholder'. Dhanbad is about 23.79N 86.43E.
- Recommendation: Replace with the embed from the real Google Maps/GBP listing for Bank More, Dhanbad (or link to the GBP share URL). Add a 'Get directions' link.
- Effort: Low | Surface: Codebase/CMS
- Verify: Load /contact; the embed pin must show Bank More, Dhanbad and match the GBP place.

### 2. [High] No verifiable Google Business Profile
- Evidence: Google Maps search fetch returned only the shell ('Google Maps'); no profile data visible. Site has no GBP/Maps link, no review widget, and sameAs lacks a GBP/Maps URL. Status: not verifiable (fetch blocked / JS-rendered). Rating, review count, categories, hours: not verifiable.
- Recommendation: Owner to confirm in GBP manager: claimed and verified; primary category 'Internet marketing service' (or 'Marketing agency'), secondary 'Website designer', 'SEO service'; Mon-Sat 09:00-19:00 hours; website and phone match; services, photos, weekly posts. Then add the GBP URL (g.page / maps cid) to sameAs and the contact page.
- Effort: Medium | Surface: Off-Site Accounts
- Verify: Search 'BuzingBee Dhanbad' in Google Maps; the panel shows the correct NAP, category and website link.

### 3. [High] NAP conflict: LinkedIn and Terms point to Kolkata
- Evidence: LinkedIn company page (fetched) shows location 'Kolkata, West Bangal 700091', website buzingbee.com, 471 followers. terms-and-conditions/page.tsx:241 states 'courts at Kolkata, West Bengal' have jurisdiction. Site footer, contact, privacy, grievance and schema all say Bank Rd, Bank More, Dhanbad 826007.
- Recommendation: Decide the canonical address. If Dhanbad: update LinkedIn location and fix Terms jurisdiction (legal review) or state a Kolkata registered office explicitly. If Kolkata is a second office, model it as a second location in schema.
- Effort: Low | Surface: Off-Site Accounts
- Verify: LinkedIn About shows the Dhanbad address; Terms jurisdiction clause consistent with the stated entity address.

### 4. [High] No dedicated Dhanbad/Jharkhand service-location pages
- Evidence: No location pages in the 57-page crawl. Local intent is carried by 8 blog 'top 10 agencies' listicles (some self-promotional, ranking-style). Dedicated service pages are the top local organic factor. GSC baseline: 'digital marketing agency in dhanbad' pos 3.81 with 8 clicks / 201 imp (CTR about 4%); 'Dhanbad digital marketing' pos 35.25.
- Recommendation: Build 2-4 genuinely unique pages, not city-swap clones: /digital-marketing-agency-dhanbad (hub with real team, office, clients, case results, FAQs), plus service-in-Dhanbad pages (SEO, Google Ads, web development) only where unique proof exists. For Bokaro, Jamshedpur, Ranchi, Hazaribagh: add pages only with real clients/case studies there; otherwise cover them in the hub's 'areas served' section. Link from the nav/footer and blog posts.
- Effort: High | Surface: Codebase/CMS
- Verify: Each page passes a swap test (changing the city name leaves it nonsensical), has under 40% shared text, and is linked within 2 clicks of home.

### 5. [Medium] Local schema: no geo, no hasMap, no GBP link; generic type
- Evidence: JSON-LD node is ['Organization','ProfessionalService'] with PostalAddress, telephone, OpeningHoursSpecification (Mon-Sat 09:00-19:00), areaServed, contactPoint areaServed 'Worldwide' (layout.tsx). Missing: geo (5-decimal lat/long), hasMap, priceRange, sameAs GBP URL, aggregateRating (must not be added without genuine, visible reviews). ProfessionalService is acceptable. public/schema.json is a stale static copy with different content.
- Recommendation: Add geo {GeoCoordinates} using the real Bank More coordinates, hasMap, GBP URL in sameAs. Keep areaServed as is but add Indian cities actually served. Resolve 'Worldwide' contactPoint vs local areaServed mismatch (use 'IN' plus 'Worldwide' only if truly offered). Delete or sync public/schema.json.
- Effort: Low | Surface: Codebase/CMS
- Verify: Rich Results/Schema validator shows geo and hasMap; the node is the only LocalBusiness-type entity sitewide.

### 6. [Medium] No on-site review/testimonial signals and no review strategy
- Evidence: No aggregateRating or review widget on homepage (0 matches); GBP review count unknown. Reputation of listicle claims depends on third-party proof.
- Recommendation: Run a GBP review-request flow (short link + WhatsApp template after project delivery, target steady 2-4 per month, ask for service and city in the text), reply to every review. Add a visible testimonials block with named clients and link to GBP reviews. Do not self-review or gate reviews.
- Effort: Medium | Surface: Off-Site Accounts
- Verify: GBP shows a rising review count with owner replies; the site displays verifiable testimonials.

### 7. [Medium] Citations not verifiable; Tier 1 India directories unchecked
- Evidence: JustDial returned HTTP 403 (not verifiable (fetch blocked)). IndiaMART, Sulekha, Clutch, GoodFirms, Bing Places, Apple Business Connect not checked (free tier, no DataForSEO). Facebook page fetched shows only the name 'Buzing Bee' (profile.php?id=, no vanity URL, no visible address or phone).
- Recommendation: Claim and match exact NAP on Bing Places, Apple Business Connect, JustDial, Sulekha, IndiaMART (if B2B services apply), Clutch, GoodFirms, LinkedIn, Facebook (add address, phone, hours, category, vanity URL), Instagram bio. Keep one canonical string: 'BuzingBee, 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007, +91 7360879787'.
- Effort: Medium | Surface: Off-Site Accounts
- Verify: Manual search of each directory; name, address and phone character-match the site.

### 8. [Medium] Brand-name variants and multiple phone numbers
- Evidence: Schema alternateName includes 'Buzing Bee', 'BuzingBee Digital', 'Buzzing Bee Dhanbad'; Facebook uses 'Buzing Bee'; LinkedIn 'BuzingBee'. Phone +91 7360879787 and separate WhatsApp +91 8603089777.
- Recommendation: Standardize the listing name to 'BuzingBee'. Do not use the misspelling in schema unless it is observed as a search query. Keep the WhatsApp number labelled as WhatsApp; use one primary phone in all citations.
- Effort: Low | Surface: Codebase/CMS
- Verify: All citations use an identical name; WhatsApp is only on the contact page as a labelled channel.

### 9. [Low] Click-to-call, directions and hours not surfaced as local conversion paths
- Evidence: Address is plain text in footer/contact; no directions link; hours in constants but schema is only Mon-Sat. Mobile local searches in India are WhatsApp/call-driven.
- Recommendation: Wrap phone in tel: links, add 'Get directions' (GBP link), WhatsApp click-to-chat with a prefilled message, and hours on the contact page. Track clicks as GA4 events.
- Effort: Low | Surface: Codebase/CMS
- Verify: tel:, wa.me and directions links exist and fire analytics events.

### 10. [Info] Proximity and India factors
- Evidence: Proximity drives most local pack variance and cannot be changed. Dhanbad queries have low competition (pos 3.81 already). Hindi/English searches, JustDial/Sulekha prominence and WhatsApp contact are specific to India. Service-area claims across 'India' and 'Worldwide' dilute local relevance.
- Recommendation: Keep the hybrid model: Dhanbad office as the entity location, with service area expressed as an on-page section; do not hide the address in GBP if customers visit (otherwise set the address as hidden and use service areas).
- Effort: Low | Surface: Off-Site Accounts
- Verify: GBP service area/address setting matches the operational model.

## What works
- Complete, consistent NAP on site: footer, contact, privacy and grievance pages and JSON-LD all use the same Dhanbad address, phone and hours.
- Schema has PostalAddress, telephone, OpeningHoursSpecification, areaServed and sameAs for four social profiles.
- Strong early local visibility: 'digital marketing agency in dhanbad' avg pos 3.81 (historical GSC baseline, not live).
- Existing Dhanbad/Jharkhand blog content gives a base to link to a proper hub page.
- Contact page already has an embed slot and phone, email and WhatsApp channels.

## Limitations
GBP rating, review count, categories and citations could not be verified (Maps is JS-rendered, JustDial returned 403). Live DataForSEO data not supplied. Ratings/review counts are not invented. GSC figures are a historical owner export.

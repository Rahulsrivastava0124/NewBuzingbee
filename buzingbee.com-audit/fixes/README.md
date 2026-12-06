# BuzingBee Fix Kit: deployment checklist

Audit date: 2026-12-06. Recheck: 2027-01-05. Source repo: `E:/Github/NewBuzingbee/BuzingBee` (Next.js 15 App Router), with blog content in the CMS at api.buzingbee.com.

The files are ordered by impact against effort. Each entry says where the change goes, how to check it, and whether it is safe to paste as is.

| # | File | Goes to | Ready to paste? |
|---|---|---|---|
| 01 | `01-organization-schema.jsonld` | Replace the `structuredData` graph in `app/layout.tsx` (keep it rendered from `SITE_CONFIG`) | Yes |
| 02 | `02-page-schema.jsonld` | `/contact`: add as a second JSON-LD block in `app/contact/layout.tsx` or `page.tsx` | Yes |
| 03 | `03-robots-or-llms.txt` | `public/robots.txt` and `public/llms.txt` | Robots part only after the owner confirms the `ai-train` value |
| 04 | `04-titles-and-descriptions.csv` | CMS `seoTitle` and `seoDescription` for blog rows; source files for static rows (see below) | Yes, after a read-through |
| 05 | `05-copy-and-offsite.md` | Homepage H1, answer blocks, contact map, form labels, visitor counter, social and directory profiles | No: needs owner decisions (below) |

## 01: Sitewide Organization graph
- What changes: drops the "Worldwide" `contactPoint.areaServed`, which conflicts with Dhanbad / Jharkhand / India; drops the `hasPart` SiteNavigationElement list, whose `@id`s no page defines; drops "Buzzing Bee Dhanbad" from `alternateName`.
- Also delete `public/schema.json`. Nothing references it, and it serves a conflicting Organization at /schema.json.
- Verify: Rich Results Test and validator.schema.org on https://buzingbee.com/ show 0 errors. `curl -s https://buzingbee.com/schema.json -o /dev/null -w "%{http_code}"` returns 404.

## 02: ContactPage + BreadcrumbList
- Verify: Rich Results Test on /contact shows BreadcrumbList with 0 errors.
- Use the same pattern on blog posts in `app/blog/[slug]/page.tsx`: Home (https://buzingbee.com/) > Blog (https://buzingbee.com/blog) > post title (canonical post URL), mirroring `app/services/[slug]/page.tsx`.

## 03: robots.txt / llms.txt
- The current policy is kept: MJ12bot, AhrefsBot, SemrushBot, DotBot and baiduspider stay blocked, and `/api/` stays disallowed.
- `Content-Signal` is optional, and Google does not act on it. The draft sets `ai-train=yes` to match today's open policy. Set it to `no` if you do not want model training.
- Verify: `curl -s https://buzingbee.com/robots.txt` shows the new lines. `curl -s https://buzingbee.com/llms.txt` mentions Dhanbad.

## 04: Titles and descriptions (37 rows)
Where each row goes, and whether to keep the " | BuzingBee" suffix:
- **Blog posts (`/blog/...`)**: CMS fields `seoTitle` and `seoDescription`. Blog titles render as absolute (`app/blog/[slug]/page.tsx`), so paste the proposed title exactly.
- **Service pages (`/services/...`)**: `metaTitle` and `metaDescription` in `lib/servicePages.ts`. Leave out " | BuzingBee", because `app/services/[slug]/page.tsx` appends it.
- **/blog, /portfolio and the legal pages**: the page's `metadata.title` (`app/blog/page.tsx`, `app/portfolio/layout.tsx`, or the `legalMetadata(...)` call in each `app/<policy>/page.tsx`). Leave out " | BuzingBee", because the root template in `app/layout.tsx` appends it.
- Add CMS validation: title at most 60 characters, description 120-160 characters.
- Rows for merged posts: if you follow the consolidation map in ACTION-PLAN.md, skip the rows for URLs that become 301s.
- Verify: rerun `crawl_site.py` and check that `title_len` is at most 65 and `desc_len` at most 160 on every page.

## 05: Copy, code snippets, off-site edits
- The H1, map, form-label and visitor-counter snippets are code changes in `app/page.tsx`, `app/contact/page.tsx` and `app/blog/[slug]/page.tsx`. Review them in a browser before shipping.
- The off-site edits are manual, in each platform's admin.

## TO CONFIRM (owner decisions; nothing below was invented or added to any file)
1. **Canonical business address.** The site, schema and footer say Dhanbad 826007. LinkedIn says Kolkata 700091, and the Terms page (`app/terms-and-conditions/page.tsx:241`) names Kolkata courts. Is there a Kolkata registered office? If yes, model it as a second location. If no, fix LinkedIn, and have the jurisdiction clause reviewed by whoever owns legal.
2. **Google Business Profile.** Does it exist, and is it verified? We need its URL and place ID (for the map embed and `sameAs`), plus exact geo coordinates for `geo` in the schema.
3. **Service area.** Is it Dhanbad / Jharkhand / India only, or truly worldwide?
4. **Proof figures.** Sources for "500+ projects", "200+ clients" and "98%" (About page), "283+ clients" (Instagram), and the homepage decorative "+248% Monthly Leads" and "+320% Growth" cards.
5. **Authors.** Named blog authors and their profile URLs, for Person bylines and schema. The About page names Rahul Kumar, Ritik Modak and Anshu Kumar. Who writes or reviews the posts?
6. **Founding date and price range**, for Organization schema. Leave them out until confirmed.
7. **Real `dateModified` per post.** The CMS `updatedAt` moved for about 31 posts between 2026-12-01 and 2026-12-05, which looks like a bulk edit.
8. **Case-study permissions.** Client approval to publish names and metrics.
9. **`Content-Signal` ai-train value**: yes or no.

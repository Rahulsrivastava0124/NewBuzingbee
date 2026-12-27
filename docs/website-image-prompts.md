# BuzingBee website: image list aur prompts

Har page par kahan image lagni hai aur uska ready prompt. Code aur live CMS data 26 Dec 2026 ko check kiya.

**Pehle ki list:** repo, `docs/` aur git history me koi purani image list ya prompt file nahi mili. Isliye neeche ka style site par lagi images (`about-team`, 3 `pillar-*`, `faq-support`, `audit-popup`) aur live blog/case-study covers dekh kar nikala hai; purane prompts ke exact shabd nahi hain.

## Summary

**Status (26 Dec 2026):** 25 images site par lag gayi hain: Home H1-H8, About A1-A4, Services S1-S5, Service pages D1-D8. Baaki: Portfolio W1-W5, Startup U1, U6-U9 (U5 lag gayi, U2-U4 hata di), Contact K1, social share G1, 404 G2, default covers C1/B0. Blog covers abhi nahi karne hain.

- **P1**: pehle karein (kharab image, ya khaali hero/card)
- **P2**: page behtar banega
- **P3**: optional

| Page | Route | P1 | P2 | P3 | Total |
|---|---|---|---|---|---|
| Home | `/` | - | 5 | 3 | 8 |
| About | `/about` | 2 | - | 2 | 4 |
| Services listing | `/services` | - | 5 | - | 5 |
| Service detail template (8 pages) | `/services/[slug]` | 8 | - | - | 8 |
| Portfolio | `/portfolio` | 5 | - | - | 5 |
| Case studies listing | `/case-studies` | - | - | 1 | 1 |
| Case study detail template | `/case-studies/[slug]` | - | - | - | 0 |
| Blog listing | `/blog` | - | - | 1 | 1 |
| Blog detail template | `/blog/[slug]` | 6 | 1 | - | 7 |
| Startup plans | `/startup` | - | 9 | - | 9 |
| Pricing | `/pricing` | - | - | - | 0 |
| Contact | `/contact` | - | 1 | - | 1 |
| Legal pages (5) | `/privacy-policy`, `/terms-and-conditions`, `/refund-policy`, `/grievance-policy`, `/cookie-policy` | - | - | - | 0 |
| Global | `(sab pages)` | - | 1 | 1 | 2 |
| **Total** | 17 routes | **21** | **22** | **8** | **51** |

33 nayi images aur 18 replacement. Skip: `/pricing`, 5 legal pages aur case study detail template (wajah unke section me). `app/api/blog/route.ts` page nahi, API hai.

## Style

Har prompt me style pehle se juda hai, isliye poora block seedha paste karein. Naya prompt likhna ho to ye use karein.

**A. Page illustration (about-team, pillars jaisa)**

```text
Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**B. Transparent object (faq-support, audit-popup jaisa)**

```text
Style: polished soft 3D illustration, rounded matte shapes, gentle studio light, friendly look. Palette: honey yellow #FDB905, violet #6D3DF2, white, light lavender, small green plant accents. Fully transparent background (PNG with alpha), clean edges, no ground rectangle, no border. No text, no watermark, no invented statistics.
```

**C. Blog / case study banner (naye covers jaisa)**

```text
Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

**Tips**

- Ek hi chat me banayein aur `about-team.webp` ya `pillar-digital-marketing.webp` reference ke taur par attach karein, taaki sab images ek jaisi dikhein.
- Text wali image me spelling zoom karke check karein. Logo hamesha baad me asli file se jodein.
- Site par wahi photo/screenshot asli batayein jo asli ho; client ke numbers AI image me na likhein.

**Portfolio W1-W5 ki jagah code me ready hai.** Di hui jagah par usi naam se file daalein; card khud dikha dega. Localhost par refresh kaafi hai, live site par naya deploy chahiye.

**File banana**

- Jagah: `BuzingBee/public/` ke andar diya hua path. Format WebP, target 150 KB se kam. Blog/case study covers admin panel se upload hote hain.
- Har image ki ek hi copy chahiye (1448 × 1086); Next.js chhote size khud banata hai.

```bash
cwebp -q 82 -resize 1448 1086 input.png -o naam.webp
```

## Page-wise list

### Home: `/`

Code: [`app/page.tsx:48`](../BuzingBee/app/page.tsx#L48), [`components/home/HomeContent.tsx:114`](../BuzingBee/components/home/HomeContent.tsx#L114)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Hero | [`components/home/HomeContent.tsx:194`](../BuzingBee/components/home/HomeContent.tsx#L194) | Animated illustration (code). Image nahi chahiye |
| Client logos + platforms | [`components/home/TrustedBy.tsx:11`](../BuzingBee/components/home/TrustedBy.tsx#L11) | Client aur brand logos. Theek hai |
| About BuzingBee | [`components/home/HomeAbout.tsx:19`](../BuzingBee/components/home/HomeAbout.tsx#L19) | `about-team.webp`. Theek hai |
| AI / Website / Marketing pillars | [`components/home/PillarSection.tsx:114`](../BuzingBee/components/home/PillarSection.tsx#L114) | 3 `pillar-*.webp`. Theek hai |
| Portfolio slider | [`components/home/HomePortfolio.tsx:20`](../BuzingBee/components/home/HomePortfolio.tsx#L20) | 9 asli website screenshots. AI image se replace mat karna |
| Case studies / Blog cards | [`components/home/HomeContent.tsx:225`](../BuzingBee/components/home/HomeContent.tsx#L225) | Admin panel se aate hain (blog section dekhein) |
| FAQ | [`components/home/HomeFAQ.tsx:38`](../BuzingBee/components/home/HomeFAQ.tsx#L38) | `faq-support.webp`. Theek hai |
| Free audit popup (har page) | [`components/Navbar.tsx:260`](../BuzingBee/components/Navbar.tsx#L260) | `audit-popup.webp`. Theek hai |

#### H1. Industries card: Real Estate

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`components/home/Industries.tsx:33-40`](../BuzingBee/components/home/Industries.tsx#L33)
- **File:** `/assets/home/industry-real-estate.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Property consultant showing a new apartment building to a young couple

```text
A friendly Indian property consultant in a violet shirt shows a young Indian couple a new apartment tower; beside them a large phone displays a property listing card with a "Book Site Visit" button, and a honey yellow map pin floats above. Mid-rise Indian apartment building with balconies in the background. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### H2. Industries card: Healthcare

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`components/home/Industries.tsx:33-40`](../BuzingBee/components/home/Industries.tsx#L33)
- **File:** `/assets/home/industry-healthcare.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Doctor talking to a patient beside a phone with an online appointment calendar

```text
A smiling Indian woman doctor in a white coat with a stethoscope stands at a small clinic desk, greeting a patient; next to her a large phone shows a calendar with a "Book Appointment" button and a card with five honey stars. A small violet medical cross icon floats above. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### H3. Industries card: Restaurants & Hospitality

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`components/home/Industries.tsx:33-40`](../BuzingBee/components/home/Industries.tsx#L33)
- **File:** `/assets/home/industry-restaurant.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Restaurant owner beside a phone with a map and a table booking button

```text
An Indian restaurant owner in a honey yellow apron stands proudly at the entrance of a warm small restaurant with a thali and biryani on the front table; beside him a large phone shows a map with a honey pin and a "Reserve a Table" button, with small heart and star icons floating around. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### H4. Industries card: Education

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`components/home/Industries.tsx:33-40`](../BuzingBee/components/home/Industries.tsx#L33)
- **File:** `/assets/home/industry-education.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Student and mother looking at a school admission page on a laptop

```text
An Indian school student in uniform with a violet backpack and a parent look at a laptop together; the screen shows a school page with an "Apply Now" button. A school building with a flag stands softly in the background, with a graduation cap and an open book icon on floating white cards. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### H5. Industries card: E-commerce & D2C

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`components/home/Industries.tsx:33-40`](../BuzingBee/components/home/Industries.tsx#L33)
- **File:** `/assets/home/industry-ecommerce.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Skincare brand owner packing an order beside her online store on a phone

```text
A young Indian woman business owner packs an order into a cardboard box at a tidy work table with skincare bottles and stacked parcels; beside her a large phone shows an online store product card with an "Add to Cart" button, and a white card with a green tick says "Order Placed". Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### H6. Why BuzingBee: bada dark card

- **Status / priority:** ✅ Lag gayi, P3
- **Jagah:** [`components/home/WhyBuzingBee.tsx:81-88`](../BuzingBee/components/home/WhyBuzingBee.tsx#L81)
- **File:** `/assets/home/why-learn-business.webp`
- **Size:** 1200 × 900 (4:3), transparent
- **Alt:** (khaali: alt="") decorative

```text
A large magnifying glass with a honey yellow rim hovering over a small Indian shop front with a striped honey and white awning; three small white cards around it show a target icon, a customer avatar and a bar chart. Must stay clearly visible on a near-black #12141C card, so use bright objects with a soft light rim. Aspect ratio 4:3. Style: polished soft 3D illustration, rounded matte shapes, gentle studio light, friendly look. Palette: honey yellow #FDB905, violet #6D3DF2, white, light lavender, small green plant accents. Fully transparent background (PNG with alpha), clean edges, no ground rectangle, no border. No text, no watermark, no invented statistics.
```

#### H7. Book a call: left panel

- **Status / priority:** ✅ Lag gayi, P3
- **Jagah:** [`components/home/BookCall.tsx:285`](../BuzingBee/components/home/BookCall.tsx#L285)
- **File:** `/assets/home/book-call.webp`
- **Size:** 600 × 348, transparent (audit-popup jaisa)
- **Alt:** (khaali: alt="") decorative

```text
A desk calendar with one date circled in honey yellow, a violet phone handset and a white chat bubble with three dots floating beside it, a small green potted plant on the left, a soft lavender organic blob behind everything. Aspect ratio 600:348 (about 16:9). Style: polished soft 3D illustration, rounded matte shapes, gentle studio light, friendly look. Palette: honey yellow #FDB905, violet #6D3DF2, white, light lavender, small green plant accents. Fully transparent background (PNG with alpha), clean edges, no ground rectangle, no border. No text, no watermark, no invented statistics.
```

#### H8. Final CTA: honey panel

- **Status / priority:** ✅ Lag gayi, P3
- **Jagah:** [`components/home/FinalCTA.tsx:57-64`](../BuzingBee/components/home/FinalCTA.tsx#L57)
- **File:** `/assets/home/final-cta-bee.webp`
- **Size:** 900 × 900 (1:1), transparent
- **Alt:** (khaali: alt="") decorative

```text
A cute smiling cartoon bee with black and honey stripes and pale lavender wings, flying upward along a violet growth arrow and carrying a small white shopping bag, with a dashed flight trail behind it. It sits on a honey yellow panel, so outline the bee with white and violet for contrast. Aspect ratio 1:1. Style: polished soft 3D illustration, rounded matte shapes, gentle studio light, friendly look. Palette: honey yellow #FDB905, violet #6D3DF2, white, light lavender, small green plant accents. Fully transparent background (PNG with alpha), clean edges, no ground rectangle, no border. No text, no watermark, no invented statistics.
```

**Skip / note:** Core Services (logos), Mission (text animation), How We Work (scroll animation), Results (numbers), Pricing, Google reviews: inme image se layout bharega, isliye nahi rakha.

### About: `/about`

Code: [`app/about/page.tsx:40`](../BuzingBee/app/about/page.tsx#L40)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Our Story | [`components/about/OurStory.tsx:10-16`](../BuzingBee/components/about/OurStory.tsx#L10) | `our-story.webp` lag gayi |
| Bottom CTA | [`components/about/AboutCTA.tsx:35-41`](../BuzingBee/components/about/AboutCTA.tsx#L35) | `about-cta.webp` lag gayi |

#### A1. Our Story: left image

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`components/about/OurStory.tsx:10-16`](../BuzingBee/components/about/OurStory.tsx#L10)
- **File:** `/assets/about/our-story.webp`
- **Size:** 1200 × 1350 (8:9 portrait)
- **Alt:** Two friends planning BuzingBee on a park bench, the idea that grew into a digital marketing team
- **Note:** Scene aapke blog "The BuzingBee Story" (park me baatcheet) se liya hai. Asli team photo ho to wahi best hai: isi size me daal dein. Neeche-right par "One partner" card image ke upar aata hai.

```text
Two young Indian friends sit on a wooden park bench under a leafy tree, one with an open laptop and one with a notebook, talking excitedly about a business idea. A dashed violet line rises from the notebook to a softer scene in the upper part of the picture: a small bright office with a team of four around a table. A tiny bee flies along the dashed line. Keep the bottom-right corner simple and empty because a small white card covers it. Aspect ratio 8:9 portrait. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### A2. Bottom CTA: right image

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`components/about/AboutCTA.tsx:35-41`](../BuzingBee/components/about/AboutCTA.tsx#L35)
- **File:** `/assets/about/about-cta.webp`
- **Size:** 960 × 1080 (8:9 portrait)
- **Alt:** BuzingBee strategist and a business owner agreeing on a growth plan over a laptop

```text
A friendly Indian woman strategist in a violet shirt and an Indian business owner in a honey yellow kurta shake hands across a small table with an open laptop showing a rising bar chart; a white card above them shows a checklist with three green ticks. Subjects centred, readable at a small 320 pixel width, so keep the details few and large. Aspect ratio 8:9 portrait. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### A3. Our Mission card

- **Status / priority:** ✅ Lag gayi, P3
- **Jagah:** [`components/about/MissionVision.tsx:38-45`](../BuzingBee/components/about/MissionVision.tsx#L38)
- **File:** `/assets/about/mission.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Shop owner looking at a growth target with a clear plan and steps to reach it

```text
An Indian shop owner stands on a short path made of three stepping stones leading to a big honey and white target with a violet arrow in its centre; beside the path a white card shows a simple checklist. Calm composition with plenty of empty space. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### A4. Our Vision card

- **Status / priority:** ✅ Lag gayi, P3
- **Jagah:** [`components/about/MissionVision.tsx:38-45`](../BuzingBee/components/about/MissionVision.tsx#L38)
- **File:** `/assets/about/vision.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Two team members looking ahead at shops, clinics, schools and property projects across a town

```text
Two Indian team members, a woman and a man, stand on a small hill looking ahead through a honey yellow telescope at a skyline of small shops, a clinic, a school and apartment towers connected by dashed violet lines, with a soft sunrise in pale honey. Calm composition with plenty of empty space. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Hero (stats cards turant neeche), Why Choose Us (6 icon cards), How We Work (4 steps): image ki zaroorat nahi. Team section page par hai hi nahi; banega to asli photos lagein, AI ke log nahi.

### Services listing: `/services`

Code: [`app/services/page.tsx:12`](../BuzingBee/app/services/page.tsx#L12)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Poora page | - | 5 tab intros me image lag gayi |

#### S1. Tab intro: Digital Marketing

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`app/services/page.tsx:88-97`](../BuzingBee/app/services/page.tsx#L88)
- **File:** `/assets/services/category-digital-marketing.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Marketing team member managing SEO, content, social media and email from one desk

```text
An Indian marketer in a honey yellow sweater works at a wide desk; four white cards float in an arc above with a magnifying glass, a document with a pencil, a heart and an envelope, all joined to the laptop by dashed violet lines. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### S2. Tab intro: Web & App Development

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`app/services/page.tsx:88-97`](../BuzingBee/app/services/page.tsx#L88)
- **File:** `/assets/services/category-web-app-development.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Developer building a website and a mobile app on two screens

```text
An Indian developer in a violet hoodie sits at a desk with a large monitor showing a website layout made of blocks and a phone standing beside it showing the matching app screen; a white card shows code brackets and another shows three connected nodes for an API. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### S3. Tab intro: Advertising

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`app/services/page.tsx:88-97`](../BuzingBee/app/services/page.tsx#L88)
- **File:** `/assets/services/category-advertising.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Marketer setting an ad budget for search, social, video and shopping ads

```text
A large honey yellow megaphone in the centre sends out four white ad cards: a search result card, a social post card with a picture, a video card with a play button and a product card with a shopping bag. A small Indian woman stands beside it adjusting a violet budget slider. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### S4. Tab intro: AI

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`app/services/page.tsx:88-97`](../BuzingBee/app/services/page.tsx#L88)
- **File:** `/assets/services/category-ai-services.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** AI assistant helping a marketing team with chat, content and predictions

```text
A friendly small white and violet robot with a glowing screen face sits at a round table between two Indian colleagues; around them float a chat bubble card, a document card with violet sparkles and a line chart whose last part is dashed to show a prediction. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### S5. Tab intro: GEO & Local

- **Status / priority:** ✅ Lag gayi, P2
- **Jagah:** [`app/services/page.tsx:88-97`](../BuzingBee/app/services/page.tsx#L88)
- **File:** `/assets/services/category-geo-services.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Local shop shown in an AI answer and on a map

```text
A large laptop shows an AI answer panel with violet sparkles and one highlighted honey result, next to a tilted city map with a big honey pin on a small shop with an awning; a dashed violet line joins the answer to the pin. An Indian shop owner waves from the shop. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** 25 service cards, stats/offer box aur bottom banner: text-heavy hain, image se bhaari ho jayenge.

### Service detail template (8 pages): `/services/[slug]`

Code: [`app/services/[slug]/page.tsx:45`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L45)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Poora template | - | Sab 8 pages ke hero me image lag gayi |

#### D1. Hero: `/services/shopify-development`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:27`](../BuzingBee/lib/servicePages.ts#L27)
- **File:** `/assets/services/shopify-development-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Boutique owner packing an order beside her online store on a laptop and phone

```text
A laptop shows an online fashion store with a product grid and a phone in front shows a kurta product page with an "Add to Cart" button; a white card with a green tick says "New Order". A young Indian woman store owner beside the laptop holds a parcel, with a violet shopping bag and a small stack of boxes on the desk. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D2. Hero: `/services/performance-marketing`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:94`](../BuzingBee/lib/servicePages.ts#L94)
- **File:** `/assets/services/performance-marketing-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Marketer showing how search, social and video ads turn into leads and sales

```text
An Indian marketer in a violet shirt stands next to a tall funnel; ad cards (one search ad, one social ad with a picture, one video ad) drop into the top and honey coins and customer avatars come out at the bottom into a white card labelled "Leads". A rupee symbol coin and a target with an arrow float nearby. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D3. Hero: `/services/ai-automation`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:161`](../BuzingBee/lib/servicePages.ts#L161)
- **File:** `/assets/services/ai-automation-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** AI agent replying to customers and moving leads into a CRM automatically at night

```text
A friendly white and violet robot assistant sits at a desk at night with a crescent moon in the window, answering three chat bubbles at once; dashed violet arrows with small gears carry the chats into a white board with three columns labelled "New", "Contacted" and "Booked". An Indian business owner relaxes with tea in the foreground. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D4. Hero: `/services/seo`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:229`](../BuzingBee/lib/servicePages.ts#L229)
- **File:** `/assets/services/seo-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** SEO specialist moving a website to the top of the search results

```text
A big browser window shows a search page with a search bar and a list of result rows; the top row is highlighted in honey with a small crown. An Indian woman SEO specialist on a short ladder places that row at the top while holding a magnifying glass; white cards around show a key icon for keywords, a speed gauge and a map pin. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D5. Hero: `/services/ai-seo-geo`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:296`](../BuzingBee/lib/servicePages.ts#L296)
- **File:** `/assets/services/ai-seo-geo-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** AI assistant recommending a local business in its answer, with sources cited

```text
A large chat window shows a user question bubble and a longer AI answer with violet sparkles; one business card inside the answer is highlighted in honey with a check mark and a small link icon as its source. An Indian business owner points happily at the card. Dashed lines connect the answer to three small source cards: a website, a review card with stars and an article. Do not use any AI company logo. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D6. Hero: `/services/social-media-marketing`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:363`](../BuzingBee/lib/servicePages.ts#L363)
- **File:** `/assets/services/social-media-marketing-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Content creator filming a reel while a teammate plans the content calendar

```text
A young Indian woman creator records a reel with a phone on a ring-light tripod; to the right a large content calendar card has honey and violet post thumbnails placed on different days, and heart, comment and share bubbles float up from the phone. A colleague in a honey yellow shirt adds one more post to the calendar. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D7. Hero: `/services/website-development`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:430`](../BuzingBee/lib/servicePages.ts#L430)
- **File:** `/assets/services/website-development-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Designer and developer building a fast business website for desktop and mobile

```text
An Indian designer and an Indian developer assemble a giant browser window from blocks: a header bar, a picture block, a text block and a honey button that says "Contact Us"; a phone beside it shows the same page in mobile layout. A white card shows a speed gauge with the needle in the green zone, without a number. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### D8. Hero: `/services/digital-marketing-agency-dhanbad`

- **Status / priority:** ✅ Lag gayi, P1
- **Jagah:** [`app/services/[slug]/page.tsx:129-137`](../BuzingBee/app/services/%5Bslug%5D/page.tsx#L129), [`lib/servicePages.ts:497`](../BuzingBee/lib/servicePages.ts#L497)
- **File:** `/assets/services/digital-marketing-agency-dhanbad-hero.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** Local shops, a clinic and a coaching centre in Dhanbad getting found on the map

```text
A lively small-city market street in Jharkhand, India, with a clinic, a coaching centre, a sweet shop and a property office side by side, low green hills behind; honey map pins hover above each building and dashed violet lines join them to a large phone in the foreground showing a map. An Indian man and woman from the marketing team talk with a shop owner. A small sign reads "Dhanbad". Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** What we do, How we work, FAQ, bottom CTA: icons/steps kaafi hain. Yahi image us page ki `og:image` ke liye bhi crop ho sakti hai.

### Portfolio: `/portfolio`

Code: [`app/portfolio/page.tsx:9`](../BuzingBee/app/portfolio/page.tsx#L9)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| 6 project cards | [`app/portfolio/page.tsx:29`](../BuzingBee/app/portfolio/page.tsx#L29) | Image ki jagah ban gayi; file aane tak halka honey panel dikhta hai |
| Peachwave Cakes & Cafe card | [`lib/home.ts:402`](../BuzingBee/lib/home.ts#L402) | Lag gayi: `/assets/work/peachwave.webp` |

#### W1. Project card: Exalt World School

- **Status / priority:** Missing, P1
- **Jagah:** [`app/portfolio/page.tsx:32-52`](../BuzingBee/app/portfolio/page.tsx#L32), [`lib/home.ts:396`](../BuzingBee/lib/home.ts#L396)
- **File:** `/assets/work/exalt-world-school-cover.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Admission campaign illustration for Exalt World School, Patna
- **Note:** Case study ka cover CMS me hai, par usme text hai; card ke liye ye saaf rahegi.

```text
A modern Indian school building with a green lawn and students in uniform walking in; in front a phone shows an ad card with a "Admissions Open" headline and a laptop shows a simple enquiry form. A honey map pin hovers above the school. No school name or crest anywhere. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### W2. Project card: Astropoints

- **Status / priority:** Missing, P1
- **Jagah:** [`app/portfolio/page.tsx:32-52`](../BuzingBee/app/portfolio/page.tsx#L32), [`lib/home.ts:398`](../BuzingBee/lib/home.ts#L398)
- **File:** `/assets/work/astropoints-cover.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Astrology services website illustration for Astropoints
- **Note:** **Pehle asli screenshot lagayein** (website project hai). Ye illustration sirf tab, jab screenshot na mile; ise client ki asli website bata kar na dikhayein.

```text
A laptop shows an astrology website with a large zodiac wheel in violet and honey and a "Book a Consultation" button; around it float small stars, a crescent moon and a birth-chart card. An Indian woman looks at the screen with interest. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### W3. Project card: Sanvi Footwear

- **Status / priority:** Missing, P1
- **Jagah:** [`app/portfolio/page.tsx:32-52`](../BuzingBee/app/portfolio/page.tsx#L32), [`lib/home.ts:400`](../BuzingBee/lib/home.ts#L400)
- **File:** `/assets/work/sanvi-footwear-cover.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Social media campaign illustration for Sanvi Footwear
- **Note:** Asli product photo ya post creative mile to wo behtar hai.

```text
A row of stylish Indian women's sandals, sneakers and juttis on honey and violet podiums, photographed by a phone on a tripod; the phone screen shows a social post of a sandal with a heart icon, and more post cards float to the right. No brand name on the shoes. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### W4. Project card: DreamzWeddings

- **Status / priority:** Missing, P1
- **Jagah:** [`app/portfolio/page.tsx:32-52`](../BuzingBee/app/portfolio/page.tsx#L32), [`lib/home.ts:404`](../BuzingBee/lib/home.ts#L404)
- **File:** `/assets/work/dreamzweddings-cover.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Matrimonial website illustration for DreamzWeddings
- **Note:** **Pehle asli screenshot lagayein** (website project hai). Ye illustration sirf tab, jab screenshot na mile; ise client ki asli website bata kar na dikhayein.

```text
A laptop shows a matrimonial website with two profile cards joined by a honey heart; beside it an illustrated Indian bride and groom in traditional wedding clothes stand under a marigold garland arch. Elegant and warm, with violet accents. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### W5. Project card: Care and Cure Clinic

- **Status / priority:** Missing, P1
- **Jagah:** [`app/portfolio/page.tsx:32-52`](../BuzingBee/app/portfolio/page.tsx#L32), [`lib/home.ts:406`](../BuzingBee/lib/home.ts#L406)
- **File:** `/assets/work/care-and-cure-clinic-cover.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Healthcare clinic website illustration for Care and Cure Clinic
- **Note:** **Pehle asli screenshot lagayein** (website project hai). Ye illustration sirf tab, jab screenshot na mile; ise client ki asli website bata kar na dikhayein.

```text
A laptop and a phone show a clean clinic website with a doctor picture, a list of three treatments as plain bars and a "Book Appointment" button; an Indian doctor and an elderly patient talk beside the screens, with a violet heart-pulse icon above. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Hero: centered text, image nahi. Home slider ki 9 live websites is page par nahi dikhti; unke screenshots pehle se hain.

### Case studies listing: `/case-studies`

Code: [`app/case-studies/page.tsx:45`](../BuzingBee/app/case-studies/page.tsx#L45)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Cards | [`components/CaseStudyCard.tsx:44`](../BuzingBee/components/CaseStudyCard.tsx#L44) | 3 published case studies, teeno me 1672 × 941 cover hai. Theek hai |

#### C1. Default cover (jab image na ho)

- **Status / priority:** Missing, P3
- **Jagah:** [`components/CaseStudyCard.tsx:51-55`](../BuzingBee/components/CaseStudyCard.tsx#L51)
- **File:** `/assets/case-studies/default-cover.webp`
- **Size:** 1672 × 941 (16:9)
- **Alt:** (card title hi alt hai)
- **Note:** Abhi sirf "Case Study" text wala placeholder hai; aaj kisi card par nahi dikhta.

```text
A white report folder labelled "Case Study" stands open on a desk, with a rising bar chart and a line arrow growing out of it, a target with an arrow on the left and a small green plant. Keep the bottom-right third empty because white metric boxes cover it. Aspect ratio 16:9. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Hero: centered text, image nahi.

### Case study detail template: `/case-studies/[slug]`

Code: [`app/case-studies/[slug]/page.tsx:203-212`](../BuzingBee/app/case-studies/%5Bslug%5D/page.tsx#L203)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Hero image | [`app/case-studies/[slug]/page.tsx:205`](../BuzingBee/app/case-studies/%5Bslug%5D/page.tsx#L205) | CMS se aati hai, theek hai. Par desktop par box 896 × 384 hai, isliye 16:9 cover ka upar-neeche mila kar ~24% cut hota hai (banner ka text bhi) |
| More case studies | [`app/case-studies/[slug]/page.tsx:341`](../BuzingBee/app/case-studies/%5Bslug%5D/page.tsx#L341) | Same covers |

**Skip / note:** Nayi image nahi chahiye. Naye case study ke liye Template T2 use karein.

### Blog listing: `/blog`

Code: [`app/blog/page.tsx:54`](../BuzingBee/app/blog/page.tsx#L54)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Cards | [`components/BlogCard.tsx:38`](../BuzingBee/components/BlogCard.tsx#L38) | 31 posts dikhte hain, sab me cover hai; 7 replace karne layak (neeche) |

#### B0. Default cover (jab image na ho)

- **Status / priority:** Missing, P3
- **Jagah:** [`components/BlogCard.tsx:45-47`](../BuzingBee/components/BlogCard.tsx#L45), [`app/blog/[slug]/page.tsx:201-205`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L201)
- **File:** `/assets/blog/default-cover.webp`
- **Size:** 1672 × 941 (16:9)
- **Alt:** (post title hi alt hai)
- **Note:** Abhi "BuzingBee Blog" text wala placeholder hai; aaj kisi card par nahi dikhta.

```text
An open laptop shows a blog article made of a picture block and grey text lines; around it float a pencil, a light bulb, a magnifying glass and a chat bubble on white cards, and a tiny bee flies past with a dashed trail. Centred composition. Aspect ratio 16:9. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Hero: centered text, image nahi.

### Blog detail template: `/blog/[slug]`

Code: [`app/blog/[slug]/page.tsx:192-206`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L192)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Cover | [`app/blog/[slug]/page.tsx:194`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194) | 16:9 box. Upload admin panel ke Blog form se hota hai, `public/` me nahi. Site post title ko hi alt banati hai; neeche ka Alt sirf reference hai |
| Baaki 24 posts | - | Cover theek. Inme se 13 covers 1536 × 1024 (3:2) hain, jinka upar aur neeche ~8%-8% cut hota hai: T3 se 16:9 kar sakte hain |

#### B1. `/blog/10-best-digital-marketing-agencies-in-india-2026-top-agencies-ranked`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-10-best-agencies-india.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** 10 Best Digital Marketing Agencies in India (2026)
- **Note:** Kyun: cover SVG file hai; WhatsApp, Facebook, LinkedIn share preview me SVG nahi dikhta.

```text
Headline on the left: "10 Best Digital Marketing Agencies in India" with "2026" on a honey strip. On the right a honey yellow trophy on a podium in front of a soft map outline of India, with small icons for search, ads and social media around it. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B2. `/blog/samay-raina-ka-comeback-ho-gaya-aapka-brand-abhi-bhi-loading-pe-hai-real-digital-marketing-strategy-2026`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-brand-loading-comeback.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** Aapka Brand Abhi Bhi Loading Pe Hai? Digital marketing strategy 2026
- **Note:** Kyun: portrait image (1122 × 1402) card me cut hoti hai, aur asli celebrity ki photo lagi hai (permission ka risk).

```text
Headline on the left: "Aapka Brand Abhi Bhi Loading Pe Hai?" with "Loading" on a honey strip. On the right a large phone shows a circular loading ring around a small shop icon, and a spotlight with a honey arrow breaks out of the screen upward. No person in the picture. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B3. `/blog/best-facebook-ads-and-lead-generation-company-in-india-2026-complete-guide-for-businesses`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-facebook-ads-lead-generation.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** Best Facebook Ads and Lead Generation Company in India (2026)
- **Note:** Kyun: portrait poster (1024 × 1536) 16:9 box me beech se kat jata hai.

```text
Headline on the left: "Best Facebook Ads & Lead Generation Company in India" with "Lead Generation" on a honey strip. On the right an Indian business owner smiles at a laptop showing a social ad card and a short list of new enquiries with green ticks, with a honey magnet pulling small customer avatars. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B4. `/blog/best-digital-marketing-agency-in-india-2026-a-complete-guide-to-choosing-the-right-partner`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-choose-right-agency-india.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** Best Digital Marketing Agency in India (2026): how to choose the right partner
- **Note:** Kyun: portrait poster (1024 × 1536) 16:9 box me beech se kat jata hai.

```text
Headline on the left: "How to Choose the Right Digital Marketing Agency" with "Right" on a honey strip. On the right an Indian business owner stands before three white agency profile cards and points at the middle one, which has a honey border and a green tick; a checklist clipboard lies on the desk. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B5. `/blog/how-buzingbee-grew-dr-nikhita-s-instagram-to-40k-followers-with-a-smart-reels-strategy`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-doctor-instagram-reels-growth.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** Smart reels strategy that grew an eye doctor's Instagram
- **Note:** Kyun: lamba phone screenshot (542 × 1206), card me kuch samajh nahi aata. Dr. Nikhita ki asli photo (unki permission se) alag se jod sakte hain; AI se unka chehra na banayein. Blog title me 40K+ aur case study me 30.9K likha hai, isliye prompt me number nahi rakha.

```text
Headline on the left: "How a Smart Reels Strategy Grew a Doctor's Instagram" with "Reels Strategy" on a honey strip. On the right a large phone shows a reel thumbnail with an eye-care illustration and a play button, with heart and follower icons rising along a honey growth arrow. No person and no follower numbers. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B6. `/blog/is-instagram-down-today-causes-updates-how-to-fix-it`

- **Status / priority:** Replace, P1
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-instagram-down-fix.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** Is Instagram down today? Causes and how to fix it
- **Note:** Kyun: phone emulator ka portrait screenshot (1168 × 1900), jisme Telegram ka error dikhta hai, Instagram ka nahi.

```text
Headline on the left: "Is Instagram Down Today?" with "Down" on a honey strip and a smaller line "Causes & How to Fix It". On the right a phone shows a photo-feed app with a grey loading feed and a warning triangle, next to a wifi icon, a refresh arrow and a small wrench. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

#### B7. `/blog/the-power-of-digital-marketing-unlocking-success-in-the-digital-age`

- **Status / priority:** Replace, P2
- **Jagah:** [`app/blog/[slug]/page.tsx:194-198`](../BuzingBee/app/blog/%5Bslug%5D/page.tsx#L194), [`components/BlogCard.tsx:38-43`](../BuzingBee/components/BlogCard.tsx#L38)
- **File:** `blog-power-of-digital-marketing.png` (admin panel upload)
- **Size:** 1672 × 941 (16:9)
- **Alt:** The Power of Digital Marketing
- **Note:** Kyun: purana design (navy/red), brand style se alag, 1080 × 608.

```text
Headline on the left: "The Power of Digital Marketing" with "Power" on a honey strip. On the right a laptop launches a honey and violet rocket upward, with search, email, social and chart icons orbiting around it. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

**Skip / note:** Article ke andar kisi post me inline image nahi hai; lambi posts me baad me 1-2 jod sakte hain. Ye list 26 Dec 2026 ke live data par hai.

### Startup plans: `/startup`

Code: [`app/startup/page.tsx:9`](../BuzingBee/app/startup/page.tsx#L9)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| No Hidden Conditions | - | Nayi image lag gayi hai (U5) |
| First 90 Days | - | Site ki purani images lagi hain (U6-U9 se badlein) |

#### U1. Hero (desktop par right side)

- **Status / priority:** Missing, P2
- **Jagah:** [`app/startup/page.tsx:21-64`](../BuzingBee/app/startup/page.tsx#L21)
- **File:** `/assets/startup/startup-hero.webp`
- **Size:** 1448 × 1086 (4:3), ek hi copy
- **Alt:** Startup founders launching their business with a small starter plan
- **Note:** Hero me abhi right side par stage wali seedhiyan hain; ye image unki jagah aayegi.

```text
Two young Indian startup founders, a woman and a man, at a small shared desk launch a honey yellow paper rocket from a laptop; a small honey piggy bank and a short stack of rupee coins on the desk show a low budget, and three growing steps in violet lead up to the right with a flag on the last one. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### U2. Launch card

- **Status / priority:** Bani hui hai, par plan cards se hata di (27 Dec 2026)
- **Jagah:** `lib/startupPlans.ts`, combo `launch`
- **File:** `/assets/startup/startup-launch.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Shop owner opening a new shop with a website and map pin

```text
A young Indian woman shop owner in a violet apron proudly opens the shutter of her small new shop with a honey yellow striped awning. Beside her a large phone shows a simple website page, and a big honey yellow map pin stands on a small street map leading to the shop door. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U3. First Customers card

- **Status / priority:** Bani hui hai, par plan cards se hata di (27 Dec 2026)
- **Jagah:** `lib/startupPlans.ts`, combo `customers`
- **File:** `/assets/startup/startup-first-customers.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Startup founder welcoming the first customers from online ads

```text
An Indian startup founder in a honey yellow shirt at a small counter happily welcomes three customers walking in along a dashed violet path. The path starts from floating white cards above: a search bar, a social media photo post and a video ad. A small honey yellow bell on the counter is ringing. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U4. Grow & Automate card

- **Status / priority:** Bani hui hai, par plan cards se hata di (27 Dec 2026)
- **Jagah:** `lib/startupPlans.ts`, combo `automate`
- **File:** `/assets/startup/startup-automate.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** WhatsApp automation replying to customers while the founder works

```text
A large phone in the centre shows a green messaging chat with rounded chat bubbles filled only with grey bars. A small friendly violet and white robot sends replies from the phone to three round customer portraits on the right. On the left a relaxed Indian woman founder with a cup of tea packs an order. Dashed violet lines lead from the phone to a small white lead list card. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U5. No Hidden Conditions section

- **Status / priority:** Lag gayi (27 Dec 2026)
- **Jagah:** `app/startup/page.tsx`, section `terms-heading`
- **File:** `/assets/startup/startup-clear-terms.webp`
- **Size:** 1182 × 1330 (8:9)
- **Alt:** Founder and BuzingBee team member going through a clear plan together

```text
An Indian startup founder and an agency team member in a violet shirt sit side by side at a small table and go through one large open document together. The document has green tick marks beside grey bars and a small rupee coin icon. A magnifying glass lies on the table. Both look relaxed and happy. Portrait composition, aspect ratio 8:9. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U6. 90 days: Week 1

- **Status / priority:** Abhi site ki purani image lagi hai, P2
- **Jagah:** `lib/startupPlans.ts`, `STARTUP_TIMELINE`
- **File:** `/assets/startup/startup-week-1-plan.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Startup founder and BuzingBee team member planning the first steps

```text
An Indian woman startup founder and an agency team member in a violet shirt sit at a small table with a notebook and a cup of tea. The founder is explaining her idea, the team member is writing notes. Above them float three white cards: a small shop icon, a group of customers icon and a rupee coin icon. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U7. 90 days: Weeks 2-4

- **Status / priority:** Abhi site ki purani image lagi hai, P2
- **Jagah:** `lib/startupPlans.ts`, `STARTUP_TIMELINE`
- **File:** `/assets/startup/startup-weeks-2-4-setup.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Team setting up a website, map listing and ad accounts

```text
Two Indian team members, a man in a honey yellow shirt and a woman in a violet kurta, build a large website page together like a puzzle, fitting the last piece into place. Around it are a honey yellow map pin on a small map card, a white card with a megaphone and a violet gear. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U8. 90 days: Month 2

- **Status / priority:** Abhi site ki purani image lagi hai, P2
- **Jagah:** `lib/startupPlans.ts`, `STARTUP_TIMELINE`
- **File:** `/assets/startup/startup-month-2-go-live.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Small rocket launching from a laptop with social posts and ads going live

```text
A small honey yellow and violet rocket takes off from an open laptop on a desk, leaving a soft cream smoke trail. An Indian man in a violet shirt watches happily with one arm raised. Two white cards float on each side: a social media photo post and a video ad, with one small chat bubble arriving. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

#### U9. 90 days: Month 3

- **Status / priority:** Abhi site ki purani image lagi hai, P2
- **Jagah:** `lib/startupPlans.ts`, `STARTUP_TIMELINE`
- **File:** `/assets/startup/startup-month-3-keep-what-works.webp`
- **Size:** 1536 × 1024 (3:2)
- **Alt:** Marketer keeping the plant that grew well and setting the weak one aside

```text
An Indian woman in a honey yellow kurta waters one tall healthy green plant in a white pot that carries small honey yellow coins like fruit. Beside it stand two small weak plants moved to one side. Behind her a white card shows a simple violet bar chart with rising bars and no numbers. Aspect ratio 3:2. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. No readable text anywhere; use plain grey or lavender bars for all copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Build your own, CTA: image nahi.

### Pricing: `/pricing`

Code: [`app/pricing/page.tsx:13`](../BuzingBee/app/pricing/page.tsx#L13)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Poora page | - | Image nahi hai |

**Skip / note:** Jaan-boojh kar koi image nahi: hero me toggle hai aur log price dekhne aate hain; image price ko neeche dhakel degi.

### Contact: `/contact`

Code: [`app/contact/page.tsx:34`](../BuzingBee/app/contact/page.tsx#L34)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Thank-you popup | [`components/ThankYouCard.tsx:10`](../BuzingBee/components/ThankYouCard.tsx#L10) | Sunny ki asli photo. Theek hai |
| Map | [`app/contact/page.tsx:355`](../BuzingBee/app/contact/page.tsx#L355) | Google Map. Theek hai |

#### K1. Right column, "Get In Touch" ke upar

- **Status / priority:** Missing, P2
- **Jagah:** [`app/contact/page.tsx:319-321`](../BuzingBee/app/contact/page.tsx#L319)
- **File:** `/assets/contact/contact-team.webp`
- **Size:** 1448 × 1086 (4:3)
- **Alt:** BuzingBee team ready to answer your call, WhatsApp or email
- **Note:** Sirf desktop par, warna mobile par form ke baad scroll badhega.

```text
A smiling Indian woman and an Indian man from a support team sit at one desk, she wears a headset and he holds a phone; three white cards float above with a violet phone icon, a green chat bubble and a honey envelope, joined to them by dashed violet lines. A small green plant on the desk. Aspect ratio 4:3. Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

**Skip / note:** Form: image nahi.

### Legal pages (5): `/privacy-policy`, `/terms-and-conditions`, `/refund-policy`, `/grievance-policy`, `/cookie-policy`

Code: [`components/LegalPage.tsx:28`](../BuzingBee/components/LegalPage.tsx#L28)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Sab ek hi template | - | Sirf text |

**Skip / note:** Skip: kanooni text hai, image se fayda nahi.

### Global: `(sab pages)`

Code: [`app/layout.tsx:47`](../BuzingBee/app/layout.tsx#L47)

| Abhi kya hai | Kahan | Status |
|---|---|---|
| Share image (og:image) | [`app/layout.tsx:47`](../BuzingBee/app/layout.tsx#L47) | `/og-image.png` 1200 × 630: purana kala design aur purana logo. **Replace** |
| Logo, favicon | [`components/Navbar.tsx:326`](../BuzingBee/components/Navbar.tsx#L326) | Theek hai |

#### G1. Social share image

- **Status / priority:** Replace, P2
- **Jagah:** [`app/layout.tsx:47`](../BuzingBee/app/layout.tsx#L47), [`app/layout.tsx:54`](../BuzingBee/app/layout.tsx#L54)
- **File:** `/og-image.png`
- **Size:** 1200 × 630 (1.91:1), PNG
- **Alt:** BuzingBee, digital marketing and AI services agency in India
- **Note:** Logo aur "Digital Marketing & AI Services" text Canva/Figma me khud jodein; AI logo bigaad deta hai. Same naam rakhein to code change nahi. PNG hi rakhein.

```text
Left half: plain empty cream space for a logo and one line of text that will be added later. Right half: an Indian marketer at a laptop with white cards above showing a megaphone, a magnifying glass, a chat bubble and a rising bar chart, joined by dashed violet lines, and a tiny bee flying past. Aspect ratio 1200:630 (1.91:1). Style: modern flat vector illustration with soft shading and clean thin outlines, friendly Indian characters with natural proportions, warm cream background #FEF8F1 with one soft pale-honey blob behind the subject. Palette: honey yellow #FDB905, violet #6D3DF2, dark plum, white, light lavender, small green plant accents. White rounded UI cards with soft shadows, thin dashed violet connector lines, small honey spark strokes. Uncluttered, generous margins, nothing cut off at the edges. Any text must be spelled exactly as given and nothing else written; use plain grey or lavender bars for all other copy. No watermark, no signature, no invented statistics.
```

#### G2. 404 page

- **Status / priority:** Missing, P3
- **Jagah:** nayi file `app/not-found.tsx`
- **File:** `/assets/home/not-found-bee.webp`
- **Size:** 1040 × 826, transparent (faq-support jaisa)
- **Alt:** (khaali: alt="") decorative
- **Note:** Abhi `app/not-found.tsx` hai hi nahi (Next.js ka default 404 dikhta hai). Page banega tabhi image lagegi.

```text
A cute cartoon bee with black and honey stripes looks puzzled at a wooden signpost with blank arrows pointing in different directions, a dashed looping flight trail behind it, on a soft lavender organic blob. Aspect ratio 1040:826 (about 5:4). Style: polished soft 3D illustration, rounded matte shapes, gentle studio light, friendly look. Palette: honey yellow #FDB905, violet #6D3DF2, white, light lavender, small green plant accents. Fully transparent background (PNG with alpha), clean edges, no ground rectangle, no border. No text, no watermark, no invented statistics.
```

## Templates (naye blog aur case study ke liye)

`[ ]` wali jagah bharein. Size 1672 × 941 (16:9). Card aur page par title hi alt ban jata hai.

**T1. Blog cover**

```text
Headline on the left: "[SHORT TITLE, MAX 8 WORDS]" with "[KEY WORD]" on a honey strip. On the right [ONE CLEAR SUBJECT, for example: an Indian shop owner looking at a laptop with a map and a pin]. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

**T2. Case study cover** (neeche-right khaali rakhein, card par metrics wahin aate hain)

```text
A small honey label at the top right reads "Case Study". Headline on the left: "[WHAT WE DID FOR THE CLIENT, MAX 9 WORDS]" with "[KEY WORD]" on a honey strip. On the right [THE CLIENT'S INDUSTRY SCENE, for example: a modern Indian apartment building with a honey map pin]. No results or numbers. Aspect ratio 16:9. Style: clean marketing blog banner. White background with flowing honey yellow #FDB905 wave shapes in the top-right and bottom-left corners, near-black #12141C bold geometric sans-serif headline, key words sitting on honey highlight strips, soft shadows, photorealistic or high-quality 3D subject on the right. Keep all text inside the centre 76% of the height and leave the bottom-right corner free of text. Leave an empty clear area at the top-left for the logo, do not draw any logo. Spell the headline exactly as given, no other text, no watermark, no invented statistics, no real person's likeness.
```

**T3. 3:2 cover ko 16:9 karna** (purani image attach karke)

```text
Extend this banner to a 16:9 canvas by adding matching background on the left and right only. Do not crop, move, resize or redraw anything, and keep every word, logo and face exactly as it is.
```

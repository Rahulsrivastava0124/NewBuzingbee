# 05: Copy, on-page code snippets and off-site profile edits (BuzingBee)

Every fact below is taken from buzingbee.com or the site source (`lib/constants.ts`). Items that need an owner decision are listed in `README.md`, not invented here.

Canonical facts used:
- Name: **BuzingBee**
- Address: 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007
- Phone: +91 7360879787. WhatsApp: +91 8603089777 (a separate number, `SITE_CONFIG.whatsapp`)
- Email: hello@buzingbee.com
- Hours: Monday to Saturday, 9:00 AM to 7:00 PM
- URL: https://buzingbee.com/

---

## 1. Homepage H1 (app/page.tsx, lines 227-237)

**Problem:** the H1 holds the rotating word list. Crawlers read it as "Grow Your Business withPerformance Marketing, SEO, Google Ads, Meta Ads, Social Media, Websites, Mobile Apps, E-commerce": no space after "with", no location, and a list in place of a heading.

**Fix:** keep a static, descriptive H1 and move the animation out of it. This changes the hero visually, so review the layout before shipping.

```tsx
<p className="text-sm font-semibold uppercase tracking-wide text-ink/60">
  Digital marketing agency in Dhanbad, Jharkhand
</p>
<h1 className="font-jakarta text-[30px] sm:text-[40px] xl:text-[46px] leading-[1.15] tracking-[-0.02em] text-ink">
  <span className="block font-medium">Grow Your Business with</span>{" "}
  <span className="block font-extrabold">Digital Marketing, SEO &amp; AI Automation</span>
</h1>
{/* decorative rotating services line, outside the H1 */}
<div className="relative mt-4 font-extrabold text-[24px] sm:text-[32px]" aria-hidden="true">
  <span className="mr-1 text-[#12141c]">
    <Highlighter action="highlight" color="#fdb905" padding={6} animationDuration={900}>
      Performance
    </Highlighter>
  </span>{" "}
  <RollingWord words={HERO_SERVICES} />
</div>
```

Do not hide a different H1 text with `sr-only`: the visible heading and the crawled heading must say the same thing.

## 2. Homepage answer block (place directly under the H1, about 55 words)

> BuzingBee is a digital marketing and AI agency at 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007. We offer SEO, Google Ads and Meta Ads, social media marketing, websites, mobile apps, AI chatbots and AI automation, plus GEO and AEO. Call +91 7360879787 or email hello@buzingbee.com. Open Monday to Saturday, 9:00 to 19:00.

## 3. /services answer block (top of page)

> **What does BuzingBee do?** BuzingBee, a Dhanbad-based agency, combines digital marketing, web and app development, paid advertising, AI automation and generative engine optimization (GEO) in one team. Services include on-page, off-page and technical SEO, content marketing, social media marketing, Google and Meta Ads, AI chatbot integration and LLM SEO. Website plans start at Rs 9,999 (see /pricing).

## 4. Per-service opener (replaces the repeated "Tailored execution designed to..." sentence)

Pattern: **What is [service]?** One sentence taken from that service's existing "What's included" line, then: "BuzingBee delivers it for businesses in Dhanbad, Jharkhand and across India. Request a free quote at /contact."

Example (SEO): **What is SEO?** Search Engine Optimization (SEO) is on-page, off-page and technical work to improve search engine rankings. BuzingBee delivers it for businesses in Dhanbad, Jharkhand and across India.

## 5. About page answer block

> **Who is BuzingBee?** BuzingBee combines strategy, creative execution and AI-first delivery in one team for startups, SMEs and scaling businesses. The team includes Rahul Kumar (Development Head), Ritik Modak (Business Strategy) and Anshu Kumar (Marketing and Operations).

Do not repeat the "500+ projects", "200+ clients" and "98%" figures in new copy until each has a source (see README).

## 6. Contact page map (app/contact/page.tsx, lines 347-350)

**Problem:** the embed is commented "Map placeholder". Its `pb=` parameter holds Kolkata coordinates (`!2d88.3629!3d22.5726`) and no place ID.

**Interim fix** (pins the real Dhanbad address, needs no API key):

```tsx
<iframe
  title="BuzingBee office on Google Maps: 01, Bank Rd, Bank More, Dhanbad"
  src="https://www.google.com/maps?q=BuzingBee%2C%2001%2C%20Bank%20Rd%2C%20Bank%20More%2C%20Dhanbad%2C%20Jharkhand%20826007&output=embed"
  loading="lazy"
  referrerPolicy="no-referrer-when-downgrade"
  className="h-full w-full border-0"
/>
<a
  href="https://www.google.com/maps/dir/?api=1&destination=01%2C%20Bank%20Rd%2C%20Bank%20More%2C%20Dhanbad%2C%20Jharkhand%20826007"
  target="_blank"
  rel="noopener"
>
  Get directions
</a>
```

**Final fix:** once the Google Business Profile is verified, replace `src` with the "Embed a map" code from that listing, so the pin and the profile are the same place.

## 7. Contact form labels (app/contact/page.tsx, about lines 147-230)

**Problem:** the inputs, selects and textarea have placeholders only, so assistive technology and AI agents cannot name the fields. Add a label to each field, with text that matches the placeholder:

```tsx
<label htmlFor="contact-name" className="sr-only">Your name</label>
<input id="contact-name" {...register("name")} placeholder="Your Name *" className={inputClasses} />

<label htmlFor="contact-email" className="sr-only">Your email</label>
<input id="contact-email" type="email" {...register("email")} placeholder="Your Email *" className={inputClasses} />

<label htmlFor="contact-whatsapp" className="sr-only">WhatsApp number</label>
<input id="contact-whatsapp" type="tel" {...register("whatsapp")} placeholder="WhatsApp Number *" className={inputClasses} />

<label htmlFor="contact-service" className="sr-only">Service you need</label>
<select id="contact-service" {...register("service")} className={inputClasses}>...</select>

<label htmlFor="contact-budget" className="sr-only">Budget</label>
<select id="contact-budget" {...register("budget")} className={inputClasses}>...</select>

<label htmlFor="contact-message" className="sr-only">Project details</label>
<textarea id="contact-message" {...register("message")} placeholder="Tell us about your project *" className={inputClasses} />
```

Keep the field names your form already registers. The names above are illustrative, so match them to the existing `register(...)` calls.

## 8. Blog visitor counter (app/blog/[slug]/page.tsx, lines 171-176)

Posts show counts such as "3 unique visitors" in the byline, which works against trust. Either remove the block, or render it only above a threshold:

```tsx
{post.views != null && post.views >= 500 && (
  /* existing views markup */
)}
```

## 9. llms.txt line 3 replacement

> BuzingBee is a digital marketing and AI services agency based in Dhanbad, Jharkhand, India (01, Bank Rd, Bank More, 826007). We build websites, web apps and mobile apps, run SEO and paid ads, and set up AI automation, LLM SEO and Generative Engine Optimization (GEO).

## 10. Off-site profile edits

Use one short bio everywhere:

> BuzingBee is a digital marketing and AI agency in Dhanbad, Jharkhand: SEO, Google and Meta Ads, websites, apps and AI automation. hello@buzingbee.com | +91 7360879787

| Platform | Edit |
|---|---|
| LinkedIn /company/buzing-bee/ | Location currently shows Kolkata, West Bengal 700091. Change it to 01, Bank Rd, Bank More, Dhanbad, Jharkhand 826007, unless Kolkata is a real registered office (see README). Replace the description with the bio above. Website: https://buzingbee.com/ |
| Instagram @buzingbee_ | Display name "BuzingBee Marketing Agency" becomes "BuzingBee". The bio says "Trusted by 283+ Clients" while the site says 200+, so use one verified figure on both. Add "Dhanbad, Jharkhand". Link: https://buzingbee.com/ |
| X @BuzingBee_ | Could not be checked (fetch blocked). Set name "BuzingBee", the bio above, and link https://buzingbee.com/ |
| Facebook (profile.php?id=61562079487441) | Could not be checked in full. Rename "Buzing Bee" to "BuzingBee", claim a vanity URL, and fill in address, phone, hours, website and category. Then update `sameAs` in app/layout.tsx. |
| Google Business Profile | Create or claim it with name "BuzingBee", the address above, phone +91 7360879787, website https://buzingbee.com/, hours Mon-Sat 9:00-19:00 and primary category "Internet marketing service". Add the profile URL to `sameAs` and to the contact page. |
| Bing Places, Apple Business Connect, JustDial, Sulekha, IndiaMART, GoodFirms, Clutch | Create listings with the same name, address, phone, bio and link, character for character. Add each live URL to `sameAs`. |

Schema follow-up: once the profiles agree, remove "Buzzing Bee Dhanbad" from `alternateName` in app/layout.tsx. A search for that spelling returns an unrelated beekeeping brand.

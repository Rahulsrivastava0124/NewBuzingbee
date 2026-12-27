# BuzingBee website: changes ki poori list

Tareekh: 27 December 2026
Status: **Step 1, 2 aur 4 ho gaye. Step 3 mein do faisle baaki.** Step 5 (Blog) aapke bolne par.

## Maqsad

1. Customer ko apne sawaal ka jawab jaldi mile: kya karte ho, bharosa kyun karun, kitna lagega.
2. Customer aasaani se enquiry kare: form, WhatsApp ya call.
3. Google par pehle Dhanbad mein upar aana, phir Jharkhand, phir India.

## Abhi ki haalat (naapi hui)

| Kya | Abhi |
|---|---|
| Homepage ki lambai | Phone par 34 screen, desktop par 20 |
| Homepage ke sections | 21 |
| Price kahan dikhta hai | Phone par 24 screen neeche |
| FAQ kahan hai | Phone par 30 screen neeche |
| Google se click (90 din) | 78 |
| "digital marketing agency in dhanbad" | Kareeb 4th position |
| "website development in dhanbad" | Kareeb 34th position |
| Google Maps, digital marketing agency | 4th |
| Google Maps, website development | Top 10 mein nahi |
| Homepage speed (Google test, phone) | 97/100, yahan kaam ki zaroorat nahi |

---

## Kaam ka order

| Step | Kaam | Status |
|---|---|---|
| 1 | Homepage | [x] 27 Dec, live |
| 2 | Dhanbad ke 2 page | [x] 27 Dec, live. Client ka kaam baaki |
| 3 | Form, button aur popup | [ ] Email khaana aur hero ka faisla baaki |
| 4 | Baaki pages | [x] 27 Dec, commit baaki |
| 5 | Blog | [ ] 4 blog ke redirect ho gaye. Heading ke link hate. 2 guide aur 5 sudhaar live. Website aur Backend live karna baaki |

Har step ke baad aap dekhoge, phir agla step shuru hoga.

---

## Step 1: Homepage

### Naya order (video ke saath 11 sections)

| No. | Section | Kya change hoga |
|---|---|---|
| 1 | Hero | "Explore Our Services" ki jagah WhatsApp button. "Clients Across India" wali line mein Dhanbad office aur Dhanbad page ka link |
| 2 | Client logos | Koi change nahi |
| 3 | Services (6 cards) | Text chhota, phone par card chhote. Offer wale button waise hi |
| 4 | Google Reviews | Koi change nahi. Trustpilot pill bhi wahi |
| 5 | Why Choose BuzingBee | 8 se 5 points. Results ke numbers isi ke neeche |
| 6 | **Video** | **Homepage par hi rahega**, koi change nahi |
| 7 | Pricing | Upar aayega. Tabs mein har service ke plan, daam wahi jo Pricing page par hain |
| 8 | Portfolio | Saath mein "See Case Studies" button |
| 9 | How We Work | Desktop par height kareeb 40% kam. Animation wahi rahega |
| 10 | Free Consultation (calendar) | Koi change nahi |
| 11 | FAQ | Design wahi. Price ka jawab seedha. Page ka aakhri section |

### Why Choose ke 8 points

| Point | Kya hoga |
|---|---|
| We Learn Your Business First | Rahega |
| Decisions Based on Numbers | Rahega |
| Everything in One Team | Rahega |
| Clear Reporting | Rahega |
| Focused on Results | Rahega |
| Plans for Your Industry | Services page ke Industries section mein jayega |
| AI Where It Helps | Hatega, AI ka card Services mein pehle se hai |
| Clients Across India | Hatega, ye baat hero mein hai |

### FAQ mein price ka jawab

- **Abhi:** "Digital marketing costs vary depending on..."
- **Naya:** "Website plans start at ₹9,999 a month, with domain, hosting and support included. SEO, ads and social media are quoted after a free call, because the price depends on your goals. Ad budget is separate and paid directly to Google or Meta."

### Homepage se kya hatega (10 sections)

| Section | Kahan jayega |
|---|---|
| About BuzingBee | About page |
| AI Automation (bada section) | Heading aur intro AI Automation page par |
| Websites (bada section) | Heading aur intro Website Development page par |
| Digital Marketing (bada section) | Intro Performance Marketing page par |
| Industries | Services page |
| Case Studies | Portfolio mein button. Apna page pehle se hai |
| Results ke numbers | Why Choose mein |
| Blog | Kahin nahi, menu mein pehle se hai |
| Platforms ki patti | Wapas lagayi, ab har logo par link hai |
| "Ready to Get More Customers" | Homepage se delete. Startup page par rahega |

Teeno bade sections ke cards service pages par dobara nahi daalunga, kyunki wahan wahi baatein pehle se likhi hain.

### Code mein kya delete hoga

`Results.tsx`, `PillarSection.tsx`, `HomeCaseStudies.tsx`, `HomeBlog.tsx` aur Platforms ki patti. Purana code git mein rahega, isliye wapas laaya ja sakta hai.

**Result (naapa hua):** phone par 34 se 17.5 screen, desktop par 20 se 10. Price phone par 24 se 8 screen par, FAQ 30 se 13 par.

---

## Step 2: Dhanbad ke 2 page

### A. Digital marketing (page pehle se hai)

Page: `/services/digital-marketing-agency-dhanbad`

- [x] Hero mein Call aur WhatsApp button
- [x] Google reviews aur rating
- [ ] Dhanbad ke 3-4 asli clients ka kaam (jaankari aani baaki)
- [x] Shuruaati price
- [x] Office ka map, pata aur time
- [x] Dhanbad ke business ke hisaab se baatein: clinic, coaching, real estate, dukaan
- [x] Dhanbad ke 3-4 aur sawaal-jawab

### B. Website development (naya page)

Page: `/services/website-development-company-dhanbad`

- [x] Dhanbad ke liye alag likha hua text, copy-paste nahi
- [x] Banayi hui websites ke screenshot
- [x] Website plans aur daam
- [x] Kitne din mein banti hai aur kya-kya milta hai
- [x] Reviews, map, Call aur WhatsApp
- [x] Footer, sitemap aur Services page mein link
- [ ] Hero ke liye ek image (abhi website development wali lagi hai)

### Doosre sheher

- **Ranchi aur Patna:** abhi nahi. Wahan ke asli client ka kaam dikhane ko ho, tab.
- Ek hi text mein sheher ka naam badal kar kai page **nahi** banayenge. Google ise spam maan sakta hai.

---

## Step 3: Form, button aur popup (poori website)

| Cheez | Abhi | Naya |
|---|---|---|
| Audit form | Naam, WhatsApp, email, city, service, budget | Naam, WhatsApp, service |
| Contact form | 6 khaane | Naam, WhatsApp, service. Message apni marzi se |
| WhatsApp OTP | Hai | Rahega, nakli lead rokne ke liye |
| Enquiry button ke naam | 7-8 alag naam | "Get Free Audit" aur "WhatsApp" |
| Popup | 40% scroll par khud khulta hai | Sirf button dabane par |
| Hero | Ghoomta text aur animation dono | Dono mein se ek |

**Check kiya:** backend bina email ke enquiry nahi leta. Isliye email abhi form mein hai. Backend badalne ke liye aapki haan chahiye. City aur budget hat gaye.

Plan wale card par button ka naam "Enquire Now" hai, kyunki wahan plan chunte hain, audit nahi maangte.

---

## Step 4: Baaki pages

| Page | Phone par abhi | Changes |
|---|---|---|
| Services | 8.5 screen | Har service ka seedha link aur shuruaati daam. Industries section yahan |
| AI, Website, Marketing pages | Naapa nahi | Homepage wali heading aur intro |
| Startup | 18 screen | Plans hero ke theek neeche. Plan aur daam wahi |
| About | 10 screen | Homepage wala About yahan, milti-julti baatein hata kar page chhota |
| Contact | 3.6 screen | Call aur WhatsApp sabse upar. Phone par form shuru mein left se kata dikhta hai, wo theek |
| Blog list | 20 screen | Pehle 9 post, phir "Load more" button |
| Pricing, Portfolio, Case Studies | 3-5 screen | Sirf button ke naam ek jaise |

**Result (naapa hua, phone par):**

| Page | Pehle | Ab |
|---|---|---|
| Services (Industries jodne ke baad) | 11.8 screen | 7.4 |
| About | 11.3 | 8.0 |
| Blog list | 20.1 | 7.5 |
| Startup | 18.4 | 18.4, par plans ab hero ke theek neeche |
| Contact | 3.6 | 3.9, Call aur WhatsApp button jude |

### Galat ya alag-alag jaankari jo theek karni hai

| Kya | Homepage | About aur Services page |
|---|---|---|
| Projects | 261+ | 500+ |
| Clients | 196+ | 200+ |

Ab har jagah homepage wale number (261+ aur 196+) hain, aur ek hi jagah se badalte hain: `stats` in `lib/data.ts`. **Ye sahi hain ya nahi, aap batao.**

Services page se "20% off when you book this week" hata diya. Homepage par New Year offer 10 January tak hai, phir apne aap hat jayega.

---

## Step 5: Blog

Blog Admin Panel se live chalte hain. **Har merge ya delete se pehle aapse alag se poochunga.**

| Blog | Kya karna hai |
|---|---|
| Top 10 Digital Marketing Agencies in Dhanbad | "Best Digital Marketing Agency in Dhanbad" guide mein merge |
| Best Digital Marketing Agency in Jharkhand + Best AI Digital Marketing Agency in Jharkhand | Ek mein merge |
| Best Digital Marketing Agency in India + 10 Best Digital Marketing Agencies in India | Ek mein merge |
| Top 10 Real Estate Marketing Agencies in Dhanbad | Ranking hata kar guide: "Real estate marketing kaise karein" |
| Top 10 Marketing Agencies for Doctors in Dhanbad | Ranking hata kar guide: "Clinic ki marketing kaise karein" |
| Is Instagram Down Today | Delete |
| Jin headings par click karne se homepage khulta hai | Link hatana |

**27 Dec, aapki haan se:** Dhanbad, Jharkhand aur India wale merge aur Instagram blog ka redirect lag gaya (`lib/blogRedirects.json`). Blog Admin Panel mein hain, isliye wapas laana aasaan hai.

**Baaki:**

- [x] Real estate aur doctors wale 2 blog guide ban gaye (live)
- [x] 11 blog ki 40 headings se homepage ka link hatana (code se, blog ka text wahi)
- [x] Real estate blog ki pehli line "Here's your blog post — ready to copy and paste:" hatana: ho gaya (live)
- [x] 4 blog mein headings lagi aur 2 blog se SEO wali lines hati (live). Purana text: `docs/blog-backup-2026-12-27/`
- [ ] Website aur Backend live karna: "Build a Brand" blog ka link save karte waqt 103 se 100 akshar ka ho gaya. Redirect aur Backend ka sudhaar code mein taiyar hai

Har purane link ko naye page par bheja jayega (redirect), taaki Google ranking kho na jaye.

---

## Har change kyun sahi hai, aur nuksaan kya ho sakta hai

**Pakka** = aapke data ya website par saaf dikha. **Research** = doosri websites ki study se. **Meri raay** = anubhav wali baat, banane ke baad dekhna hoga.

### Badalna ya jodna

| Change | Kyun sahi hai | Nuksaan ya risk | Kitna pakka |
|---|---|---|---|
| Homepage chhota | Phone par 34 screen hai. Study mein 74% dekhne ka samay pehli 2 screen par gaya | Google ke liye homepage par text kam hoga | Research |
| Price upar | Abhi 24 screen neeche hai, zyadatar log wahan tak nahi pahunchenge | Kuch log daam dekh kar turant ja sakte hain, par wo shayad customer bhi nahi bante | Meri raay |
| FAQ mein seedha daam | "Depends" se sawaal ka jawab nahi milta | Daam badle to FAQ bhi badalna hoga | Pakka |
| Hero mein WhatsApp | India mein 70% se zyada log business ko message karna pasand karte hain (survey Meta ka hai) | "Explore Our Services" button hatega, par services menu aur agle section mein hain | Research |
| Form chhota | Kam khaane se aksar zyada log form bharte hain | Bekaar lead badh sakti hai, isliye OTP rahega. Email aur city call par poochni hogi | Research, har jagah sach nahi |
| Popup khud na khule | Padhte waqt popup se log chidhte hain | Popup se abhi jo lead aati hai wo kam ho sakti hai. **Gin liya (27 Dec): popup se ab tak 1 lead, contact form se 32** | Research |
| Ek jaise button | 7-8 naam se samajh nahi aata ki farak kya hai | Koi khaas nahi | Meri raay |
| Dhanbad page mazboot | Google aapko Dhanbad mein hi dikhata hai. Homepage se iska link sirf footer mein hai | Asar mein hafte ya mahine lag sakte hain | Pakka |
| Dhanbad website page | Is search par 34th position hai aur iska apna page hi nahi | Text copy hua to fayda nahi hoga | Pakka |
| Projects ke number ek jaise | Do page par do alag number hain | Koi nahi | Pakka |

### Hatana

| Kya hatega | Hatana kyun sahi hai | Nuksaan ya risk |
|---|---|---|
| AI, Websites, Marketing ke 3 bade section | Yahi baatein upar ke 6 service cards aur service pages par hain | Inke keyword homepage se kam honge, isliye heading aur intro service pages par jayega |
| About section | About page pehle se hai | Naye customer ko parichay ek click door milega |
| Industries | Phone par 3.4 screen leta hai | Clinic ya school wale ko homepage par apna naam nahi dikhega. Services page par dikhega |
| Case Studies | Portfolio ke saath do baar kaam dikhta hai | Results kam dikhenge, isliye Portfolio mein button rahega |
| Results section | Number Why Choose mein aa jayenge | Koi nahi |
| Blog section | Yahan customer enquiry chhod kar padhne chala jata hai | Naye blog ko homepage se link nahi milega. Blog page se milta rahega |
| Platforms ki patti | Google, Meta ke logo service cards par pehle se hain | Koi khaas nahi |
| Aakhri "Ready to Get More Customers" | Calendar ke turant paas wahi baat dobara | Koi nahi |
| Milte-julte blog | Aapas mein aur aapke hi pages se ladte hain | Galat redirect hua to click ja sakte hain, isliye ek-ek karke |
| "Is Instagram Down" blog | Iska aapke customer se lena-dena nahi | Koi khaas nahi |

### Kya hatana sahi NAHI hai, aur kyun

| Cheez | Kyun nahi hatana |
|---|---|
| Google Reviews | 5.0 rating aur 113 reviews aapka sabse bada bharosa hai. Maps ke pehle 10 mein bahut kam ki 5.0 hai |
| Video | Aapka apna brand dikhata hai, aur aapne ise homepage par rakhne ko kaha hai |
| Portfolio | Customer kaam dekh kar hi bharosa karta hai |
| Pricing | Daam chhupane se customer doosri website par jata hai |
| FAQ | Customer ke sawaal yahin khatam hote hain, aur Google bhi ise padhta hai |
| Calendar | Seedhi call book hoti hai |
| WhatsApp OTP | Iske bina nakli number aayenge |
| "Best Agency in Dhanbad" guide blog | 3 mahine mein Google par 244 baar dikha aur 2 click laya. Ise sudharna hai, hatana nahi |
| Homepage ka title aur H1 | Homepage se hi 76 mein se 68 click aate hain. Layout ke saath title bhi badla to pata nahi chalega kisse kya hua |
| Purane page ke link | Bina redirect hataye to Google ranking aur click dono jayenge |

### Kaise pata chalega ki change sahi tha

Live karne ke 4 aur 8 hafte baad in number ko dekhenge:

| Kya | Abhi |
|---|---|
| Google se click (90 din) | 78 |
| Homepage ke click (90 din) | 68 |
| "digital marketing agency in dhanbad" | Kareeb 4th |
| "website development in dhanbad" | Kareeb 34th |
| Har mahine ki enquiry | Admin Panel se dekhni hai |

Number gire to jis step se gire, use wapas kar sakte hain. Isi liye kaam 5 alag step mein hai.

---

## Jo bilkul nahi badlega

- Heading left aur sub heading right wala layout
- Homepage ka video
- Google Reviews ki jagah, rating card aur Trustpilot pill
- FAQ ka design
- Menu
- Startup aur website plans ke daam

---

## Aapko kya karna hai

### Google listing (ye website se bhi pehle karo)

- [ ] Main category "Marketing consultant" se **"Marketing agency"** karo
- [ ] "Website designer" category jodo, agar nahi hai
- [ ] Website aur listing ka time ek jaisa karo. Website par 9 baje hai, listing par 10 baje
- [ ] Har hafte 2-3 asli customers se review lo, bina paise ya discount ke
- [ ] Review ke jawab mein "best agency in Ranchi" jaisi line mat likho, kaam ki baat likho
- [ ] Services, daam aur nayi photos daalo

### Mujhe ye batao

- [ ] Office ka sahi time: 9 baje ya 10 baje?
- [ ] Projects aur clients ka sahi number
- [ ] Dhanbad ke 3-4 clients ke naam, aur unke liye kya kaam kiya
- [ ] Services page ka 20% off sach mein chal raha hai?
- [ ] Hero mein kya rakhein: ghoomta text ya animation?

Step 1 inke bina bhi shuru ho sakta hai. Step 2 ke liye client ki jaankari chahiye.

---

## Har step ke baad kya check hoga

- Desktop, tablet aur phone par dikhna
- Light aur dark mode
- Saare link aur button
- Code ki jaanch (TypeScript)
- Google ke liye title, FAQ aur sitemap

Commit ya live tabhi hoga jab aap bologe.

## Dhyan rahe

- 16 December se Google ka bada update chal raha hai, isliye position abhi upar-neeche ho sakti hai.
- Homepage ka text kam karne se ranking par thoda asar pad sakta hai. Isliye zaroori text service pages par ja raha hai.
- Google par No. 1 ki guarantee koi nahi de sakta.

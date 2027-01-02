# CRM: client ko dene wala, poora plan

Tareekh: 29 December 2026. Faisle pakke: 30 December 2026
Status: **Sirf plan. Code mein abhi kuch nahi badla.**

Ye file BuzingBee ki apni team ke liye hai. Isme kharcha, khatre aur kamiyan bhi likhi hain, isliye client ko ye file mat bhejna.

## 1. Kya bana rahe hain

Client CRM mahine ke paise dekar chalayega. Usko milega:

1. Leads aur pipeline
2. Telecaller app (call, follow-up, call record)
3. Meta (Facebook, Instagram) aur Google Ads ki leads apne aap
4. WhatsApp: zaroori message (utility) aur offer wale message (marketing)
5. HR: salary, incentive, leave, payslip
6. Call recording
7. Apni team ke liye custom role aur permission

**Client ko nahi milega:** blogs, case studies, website traffic, website enquiries, invoice, expense, wallet, loan. Ye sirf BuzingBee ke apne panel mein rahenge.

### Bade faisle

Baaki sab faisle hissa 13 mein hain.

| Baat | Faisla |
|---|---|
| Naam | Abhi sirf **CRM** (BuzingBee CRM). Pehle socha hua naam 30 December 2026 ko hata diya. Andar client ka apna logo, logo na ho to company ka naam |
| Naya client | Pehle hum banayenge, BuzingBee ke Super admin se. Khud sign up baad mein |
| Plan | Teen: Startup, Boost Up, Grow (31 December 2026) |
| Hisse | HR aur call recording haan. Invoice aur expense nahi |

---

## 2. Teen plan

| | Startup | Boost Up | Grow |
|---|---|---|---|
| Telecaller | 5 | 10 | 20 |
| Office login (owner bhi isi mein) | 3 | 5 | 10 |
| 1 mahina | ₹2,000 | ₹3,000 | ₹6,000 |
| 3 mahine, har mahine | ₹1,800 | ₹2,700 | ₹5,400 |
| 6 aur 12 mahine, har mahine | ₹1,500 | ₹2,250 | ₹4,500 |
| Leads, telecaller web login, app aur recording, leave aur salary, reports aur roles | Haan | Haan | Haan |
| WhatsApp Web message (lead se ek click, message khud bhejna) | Haan | Haan | Haan |
| Apna WhatsApp number | Soon | Soon | Soon |
| Automation | - | Soon | Soon |
| Campaigns | - | - | Soon |

**"Soon" = abhi bana nahi ya chalu nahi.** Card par bhi yahi likha aata hai. Client se inka paisa ye keh kar mat lena ki ye chal rahe hain. Jab bane: `Backend/services/crmPlans.js` ke `FEATURES` se `soon` hatao, aur server par us plan se neeche walon ke liye band karo (abhi sirf telecaller aur login ki ginti ki rok lagti hai).

**Beech mein plan badalna:**

- Bada plan: aaj se shuru. Purane plan ke bache hue dinon ka paisa naye bill mein se kam ho jaata hai. Purana bill pehle paid hona chahiye.
- Bache dinon ka paisa naye bill se zyada ho to zyada mahine chunne honge. Paisa wapas nahi jaata.
- Chhota plan: abhi wala khatam hone par.
- Free trial Startup ki limit par chalta hai.

### Startup ka poora hisaab

| Kitne samay ka | Har mahine | Ek saath dena | GST (18%) jodkar | Monthly se bachat |
|---|---|---|---|---|
| 1 mahina | ₹2,000 | ₹2,000 | ₹2,360 | - |
| 3 mahine | ₹1,800 | ₹5,400 | ₹6,372 | ₹600 |
| 6 mahine | ₹1,500 | ₹9,000 | ₹10,620 | ₹3,000 |
| 12 mahine | ₹1,500 | ₹18,000 | ₹21,240 | ₹6,000 |

**GST har cheez par alag se lagega.** Client ko daam batate waqt "+ GST" zaroor likhein.

### Setup aur extra ka daam

| Kya | Daam (+ GST) | Kab |
|---|---|---|
| Telecaller setup (app, telecallers, leads) | ₹1,800 | Ek baar |
| WhatsApp setup (number jodna) | ₹1,800 | Ek baar, sirf WhatsApp lene par |
| WhatsApp template | ₹2,000 har template | Jab naya template bane |
| Plan se upar har telecaller, kisi bhi plan mein | ₹500 har mahine | Jab tak wo telecaller hai |

Zyada telecaller hone par client ya to ₹500 har telecaller dega, ya bada plan lega. Startup mein 2 log badhane se Boost Up sasta ya barabar pad jaata hai (1 mahina: ₹3,000).

**Misaal, pehla bill** (1 mahina, dono setup, 2 template):

| | |
|---|---|
| Startup, 1 mahina | ₹2,000 |
| Telecaller setup | ₹1,800 |
| WhatsApp setup | ₹1,800 |
| 2 template | ₹4,000 |
| **Kul** | **₹9,600** |
| GST 18% ke saath | **₹11,328** |

Meta ka message kharcha isme nahi hai, wo client seedha Meta ko dega.

### Free trial

7 din. Client ko jodte waqt aap ise badha sakte ho: **kam se kam 7 din, zyada se zyada 30 din.** Ek company ko ek hi baar.

### Refund

- Pehle 3 mahine mein refund nahi.
- 3 mahine ke baad chhode to bache hue poore mahino ka paisa wapas.
- Yaani ye 6 aur 12 mahine wale plan par hi lagta hai.

| Plan | Kab chhoda | Wapas (GST se pehle) |
|---|---|---|
| 6 mahine, ₹9,000 | 4 mahine baad | 2 × ₹1,500 = ₹3,000 |
| 12 mahine, ₹18,000 | 5 mahine baad | 7 × ₹1,500 = ₹10,500 |

**Faisla baaki:** is niyam mein ek chhed hai. Client 12 mahine wala plan le (₹1,500), 3 mahine baad chhode, to use 3 mahine sirf ₹4,500 mein pad gaye. Jabki 3 mahine wala plan ₹5,400 ka hai. Bachav: chhodne par beete hue mahine us samay wale daam se gine jayein (3 se 5 mahine ₹1,800, 6 se upar ₹1,500), phir baaki wapas.

### Meri samajh

- "Tally" ka matlab maine telecaller liya hai, Tally software nahi.
- Setup aur template ka paisa kaam shuru hone se pehle liya jayega, aur wo wapas nahi hoga, kyunki wo kaam ho chuka hota hai.
- ₹500 har mahine ka hai, chahe plan 1 mahine ka ho ya 12 ka.

Maine ₹1,800 aur ₹1,500 ko **har mahine ka daam** maana hai, poore samay ka nahi.

### Market se tulna

| CRM | Daam | 5 log, 1 saal |
|---|---|---|
| **CRM Start** | ₹1,500/month, 5 telecaller | **₹18,000** |
| TeleCRM | ₹799 per user/month (saal ka plan) | ₹47,940 |
| Bigin (Zoho) Express | ₹400 per user/month (saal ka plan) | ₹24,000 |
| NeoDove NeoOne | ₹17,499/year, 10 users tak | ₹17,499 |

**Dhyan dein:** NeoDove lagbhag isi daam mein 10 users deta hai. Uske WhatsApp API ka paisa alag hai. Isliye bechte waqt hamari baat ye honi chahiye: Meta/Google leads, HR aur setup sab ek jagah, aur Hindi mein madad. Sirf "sasta hai" kehna kaafi nahi.

Ye daam un companies ki website aur doosri sites se hain, GST alag ho sakta hai.

### WhatsApp ka kharcha alag

- Client apna card/payment seedha Meta mein lagayega. BuzingBee beech mein paisa nahi lega.
- Marketing message kareeb ₹0.86, utility kareeb ₹0.13 se ₹0.15. Ye doosri websites ke daam hain. Meta ke page par rupaye ki rakam seedhi nahi likhi, wo rate card file mein hai. Client ko batane se pehle wahi file dekhni hai.
- Customer ke message ka jawab dena: har number par mahine ke 1,000 message free, uske baad paisa lagta hai (1 October 2026 se).
- **Misaal:** 1,000 logon ko ek offer bhejne ka kharcha kareeb ₹860.

---

## 3. Kaun kahan se login karega

| Kaun | Kahan | Kya dekhega |
|---|---|---|
| **BuzingBee (aap)** | super.buzingbee.com, menu mein "CRM" | Sab clients ki list, plan, payment, kaun chal raha hai. **Client ki leads nahi** |
| **Client ka owner aur admin** | crm.buzingbee.com | Apni company ka sab kuch |
| **Client ki team** | crm.buzingbee.com | Jitna unke role mein diya gaya |
| **Telecaller** | Mobile app, aur crm.buzingbee.com | App: apni leads, call, leave, salary. Website: sirf apni leads |
| BuzingBee ki apni team | admin. aur team.buzingbee.com | Website, enquiry, finance. **Leads nahi.** CRM app mein ye log nahi aate |
| BuzingBee khud, client ki tarah | crm.buzingbee.com | Apni leads, telecaller, phone. Owner ka alag login |

- **CRM ka ek hi address hai** (31 December ko aapne bola): owner, office team aur telecaller sab crm.buzingbee.com par login karte hain. Kya dikhega, ye role se tay hota hai. `admin.crm` aur `team.crm` bhi yahi cheez kholte hain.
- super., admin. aur team.buzingbee.com jaise hain waise hi rahenge (website aur finance ke liye). CRM ke liye **alag super address nahi hai**: companies ki onboarding super.buzingbee.com mein hi hai.
- Sab clients ka address ek hi hai. Kiski company khulegi, ye **login se** tay hoga, address se nahi. Isse koi address badal kar doosre client ka data nahi khol sakta.
- Login aaj jaisa hi: WhatsApp ya email par code. Password nahi.
- Ek number do companies mein ho (telecaller ne naukri badli): code sahi daalne ke **baad** company chunne ko milega. Pehle nahi, warna koi bhi number daal kar pata kar lega ki wo kahan kaam karta hai.

---

## 4. Roles aur permissions

### Do alag duniya

"Super admin" ka matlab hai poore system ka maalik. Client ko ye role **kabhi nahi** milega. Isliye do hisse hain:

1. **BuzingBee ka role** (super.buzingbee.com): companies aur paisa sambhalta hai
2. **Company ka role** (CRM ki website, app): sirf apni company ke andar chalta hai

### Kaise bana hai (30 December)

Har page ke char kaam hain: **C** = banana (create), **R** = dekhna (read), **U** = badalna (update), **D** = hatana (delete). Jo kaam us page par hota hi nahi, wahan screen par "–" dikhta hai. Ek permission doosri maangti hai to wo khud lag jaati hai (jaise badalne ke liye dekhna).

Role ki screen dono jagah ek jaisi hai: **Edit role** mein naam, kahan login hoga, aur Menu / Create / Read / Update / Delete / All ka table. Permission na ho to menu, button aur page teeno band, aur server bhi mana karta hai.

- **BuzingBee ka panel:** Admin > Roles & permissions. Sirf super admin badal sakta hai. Kisi ek insaan ke liye alag permission bhi rakh sakte hain ("Only theirs").
- **CRM:** Team page. Client ka owner ya jiske paas Roles ki permission ho. Koi apne se zyada nahi de sakta. Yahan permission role se hi milti hai, ek insaan ke liye alag nahi.
- List ek hi jagah hai: `Backend/utils/permissions.js`. Naya page aaye to row wahin judegi.

### BuzingBee ke panel ke roles

| Hissa | Page | Admin | Manager | Sales | HR | Accounts | Content writer |
|---|---|---|---|---|---|---|---|
| **Leads** | Leads (CRUD) | CRUD | CRU | CRU | - | - | - |
|  | Everyone's leads (R) | R | R | - | - | - | - |
|  | Give leads to others (U) | U | U | - | - | - | - |
|  | Leads from a file (C) | C | C | - | - | - | - |
|  | Everyone's calls (R) | R | R | - | - | - | - |
|  | Analytics and reports (R) | R | R | R | - | - | - |
|  | Lead settings (U) | U | - | - | - | - | - |
| **Telecallers** | Telecallers (CRUD) | CRUD | R | - | CRUD | - | - |
|  | Leaves (CRUD) | CRUD | CRU | - | CRUD | - | - |
|  | Salary and slips (CRU) | CRU | - | - | CRU | - | - |
|  | Aadhaar and papers (CRD) | CRD | - | - | CRD | - | - |
|  | Phones (RUD) | RUD | RU | - | R | - | - |
| **Finance** | Company clients (CRUD) | CRUD | - | - | - | CRU | - |
|  | Personal clients (CRUD) | CRUD | - | - | - | - | - |
|  | Invoices (CRUD) | CRUD | - | - | - | CRU | - |
|  | Payments (CD) | CD | - | - | - | C | - |
|  | Expenses (CRU) | CRU | - | - | - | CRU | - |
|  | Wallet (R) | R | - | - | - | R | - |
| **Website** | Enquiries (RUD) | RUD | RU | R | - | - | - |
|  | Blogs (CRUD) | CRUD | - | - | - | - | CRU |
|  | Case studies (CRUD) | CRUD | - | - | - | - | CRU |
|  | Website analytics (R) | R | R | - | - | - | R |
| **Team** | Users (RU) | RU | - | - | - | - | - |
| | **Kul** | 59 | 17 | 5 | 15 | 11 | 7 |

Role mein nahi milta, **sirf super admin**: kharcha manzoor karna, loans, company ka wallet, company/email/WhatsApp settings, CRM ke clients aur bill, aur roles badalna.

### CRM (client) ke roles

Owner ke paas sab kuch, use role nahi chahiye. Telecaller app chalata hai, aur website par sirf apni leads dekhta aur badalta hai: export, reports, team aur doosron ki leads nahi.

| Hissa | Page | Admin | Manager | HR | Sales |
|---|---|---|---|---|---|
| **Leads** | Leads (CRUD) | CRUD | CRU | - | CRU |
|  | Everyone's leads (R) | R | R | - | - |
|  | Give leads to others (U) | U | U | - | - |
|  | Leads from a file (C) | C | - | - | - |
|  | Everyone's calls (R) | R | R | - | - |
|  | Analytics and reports (R) | R | R | - | R |
|  | Lead settings (U) | U | - | - | - |
| **Telecallers** | Telecallers (CRUD) | CRUD | R | CRUD | - |
|  | Leaves (CRUD) | CRUD | CRU | CRUD | - |
|  | Salary and slips (CRU) | CRU | - | CRU | - |
|  | Aadhaar and papers (CRD) | CRD | - | CRD | - |
|  | Phones (RUD) | RUD | R | - | - |
| **Team** | Office people (CRUD) | CRUD | - | - | - |
|  | Roles (CUD) | CUD | - | - | - |
| | **Kul** | 34 | 12 | 14 | 4 |

Client naya role khud bana sakta hai. Plan aur payment sirf owner dekhta hai.

### Aage judenge

Ye abhi nahi bane, isliye list mein nahi hain. Jab feature banega tab uski row judegi: Team Leader ("apni team" ki leads), Marketing role, Meta/Google account jodna, WhatsApp chat, automation aur campaign, recording delete, activity log.

### Office login ki ginti

Startup mein 3, Boost Up mein 5, Grow mein 10, owner bhi isi mein. Startup mein owner ke baad sirf 2 log web par login kar sakte hain. Yaani Admin, Manager, HR aur Sales mein se **koi 2 log**. Telecaller isme nahi gine jaate.

Chhoti company mein ek hi insaan HR aur leads dono dekhta hai. Uske liye naya role banega jisme dono ki permission on hon.

### Role ke niyam

1. Koi bhi apne se zyada permission kisi ko nahi de sakta.
2. Owner ke alawa koi owner ko nahi badal sakta. Company mein hamesha ek owner rahega.
3. Role badla to asar turant hoga (aaj bhi aisa hi hai).
4. Jis role mein log hain use delete karne se pehle un logon ko doosra role dena hoga.
5. Rok **server par** lagegi. Sirf button chhupana kaafi nahi.
6. Export, delete, role badalna, recording sunna aur campaign bhejna activity log mein likha jayega.
7. Aaj ke BuzingBee users ki permission waisi hi rahegi, kisi ki nahi badlegi.

---

## 5. Har portal ke pages

### super.buzingbee.com, "CRM" (BuzingBee)

| Page | Kya hoga |
|---|---|
| Home | Kitne client chalu, is mahine kitna paisa aaya, kiska plan 7 din mein khatam, kiski leads aana band |
| Companies | List: naam, plan, telecaller 3/5, khatam hone ki tareekh, aakhri baar kab use kiya |
| Company banana | Naam, owner ka naam/phone/email, plan, kitne mahine, shuru ki tareekh |
| Company detail | Plan badhana, payment likhna, rokna/chalu karna, jude hue account ki haalat, notes |
| Payments | Kisne kab kitna diya |
| WhatsApp templates | Client ke liye template banana aur Meta se pass hua ya nahi dekhna |
| Activity | BuzingBee ki team ne kya kiya |

**Client ka data dekhna:** aap seedha nahi dekh paoge. Owner "BuzingBee ko 24 ghante ke liye andar aane do" dabayega, tabhi khulega, aur har kaam log mein likha jayega. Client yahi sawaal sabse pehle puchega: "aap hamari leads dekh sakte ho?" Iska saaf jawab hona chahiye.

### CRM ki website: client ka owner/admin

Home, Leads (list aur board), Calls, Telecallers, HR, WhatsApp (chat, automation, campaign, template), Lead sources (Meta, Google), Reports, Users aur Roles, Settings, Plan.

### CRM ki website: client ki team

Wahi pages, par sirf wo jo role mein on hain. Alag panel nahi banega, code ek hi rahega.

### App (telecaller)

Aaj wali hi app. Sirf ye badlega: "BuzingBee" ki jagah client ki company ka naam, aur WhatsApp chat.

---

## 6. Poora flow

![CRM ka poora flow](crm-flow.png)

### 6.1 Naya client

1. Aap super.buzingbee.com mein company banate ho. Phir ya to free trial dete ho (7 se 30 din), ya Startup plan aur samay chunte ho
2. Payment aane par likhte ho (UPI ya bank), setup aur template ka bhi. Trial mein mahine ka paisa nahi. Trial khatam hone tak plan na liya to wahi hoga jo plan khatam hone par hota hai (6.3), bas 7 din ki chhoot nahi milegi
3. Owner ko WhatsApp/email par login ka link jaata hai
4. Owner login karta hai. Shuru ki list dikhti hai: logo, lead stages, telecaller jodo, app install karo, Meta/Google jodo, WhatsApp jodo
5. Aap call par setup mein madad karte ho
6. Pehli lead aur pehli call aate hi super.buzingbee.com mein "chalu ho gaya" dikhta hai

### 6.2 Ad se lekar deal tak

1. Customer Facebook ya Google ad ka form bharta hai
2. Lead CRM mein aati hai, saath mein campaign aur form ka naam
3. Number pehle se hai to nayi lead nahi banti. Purani lead par likha jaata hai "dobara enquiry ki" aur wo upar aa jaati hai
4. Lead us telecaller ko milti hai jiske paas sabse kam khuli leads hain. Jo aaj leave par hai use nahi milti
5. Telecaller ke phone par notification
6. Customer ko WhatsApp: "Aapki enquiry mil gayi"
7. Telecaller app se call karta hai. Call aur recording apne aap jud jaati hai
8. Call nahi uthi: WhatsApp "Humne call kiya tha", aur agla follow-up lag jaata hai
9. Meeting tay hui: ek din pehle aur ek ghanta pehle reminder
10. Deal won: telecaller ka incentive HR mein apne aap jud jaata hai
11. Report: kis campaign se kitni lead, kitni call, kitni deal

### 6.3 Plan khatam hone par

| Kab | Kya hoga |
|---|---|
| 7 din aur 1 din pehle | Owner ko WhatsApp aur email |
| Khatam hone ke din | 7 din aur chalta rahega, upar laal patti dikhegi |
| 7 din baad | Sirf dekh sakte hain. Nayi call, message aur campaign band. **Meta/Google ki leads aati rahengi**, taaki client ka nuksaan na ho |
| 60 din baad | Do baar bata kar data delete. Usse pehle owner sab download kar sakta hai |

### 6.4 Telecaller naukri chhod de

Admin use hatata hai → app turant logout → uski leads doosre ko → purani call aur recording company ke paas → payslip bhi rehti hai → jagah khaali, naya telecaller jod sakte hain.

### 6.5 Client chhod kar jaye

Owner leads, calls aur payslip download karta hai → Meta, Google, WhatsApp ka jod hat jaata hai → WhatsApp number client ka hi rehta hai → 60 din baad data aur recording delete.

---

## 7. Google leads

**Sabse aasan, isliye pehle.** Kisi ki manzoori nahi chahiye.

1. CRM har client ko ek link aur ek key deta hai
2. Client (ya aap) Google Ads mein lead form ke andar "Webhook integration" mein dono daalta hai
3. "Send test data" dabate hain, CRM mein "Test lead aa gayi" dikhta hai
4. Ab asli leads turant aati hain

**Dhyan rakhne wali baatein:** Google ek lead do baar bhej sakta hai, isliye `lead_id` se rokenge. Key galat ho to lead nahi lenge. Test lead asli list mein nahi jayegi. Hamara server kharab ho to Google dobara bhejta hai.

## 8. Meta leads

1. Client "Facebook jodo" dabata hai aur apne Facebook se login karta hai
2. Apna Page chunta hai
3. CRM uske forms dikhata hai: kaunsa form kis product aur kis team ko
4. Lead aate hi Meta hamein batata hai, hum poori lead utha lete hain

**Ban gaya (31 December 2026):** CRM mein "Meta leads" page. Code taiyaar hai, asli Meta par abhi test nahi hua. Product Page ke hisaab se chunte hain, har form ke hisaab se nahi. Form mein product ka naam ho to wahi lagta hai.

**Meta par ye karna hai (WhatsApp wali hi app mein):**

1. Facebook Login for Business > Configurations: ek nayi configuration, type General, token System-user (kabhi khatam na hone wala), asset Pages. Permissions: `leads_retrieval`, `pages_show_list`, `pages_read_engagement`, `pages_manage_metadata`, `pages_manage_ads`, `ads_management`. Uska ID server par `META_LEADS_CONFIG_ID` mein
2. Webhooks > Page: callback `https://api.buzingbee.com/api/hooks/facebook`, verify token `META_WEBHOOK_VERIFY_TOKEN` wala hi, field `leadgen`
3. App Review mein upar wali permissions maangna. App Live hone se pehle sirf app ke apne logon ki bhari hui leads aati hain

**Shuru mein hi karna hai, kyunki intezaar Meta ka hai:**

- Meta par BuzingBee ka business verification
- Meta app aur App Review (leads padhne ki permission)
- Privacy policy mein CRM ka hissa, aur data delete karwane ka tareeka
- Review ke liye video, jisme app chalta hua dikhe

**Dikkat jo aayegi:** jis insaan ne Facebook joda wo Page se hat gaya to leads band ho jayengi. Isliye rozana jaanch hogi, aur leads rukne par owner aur aapko turant khabar jayegi. Rozana ek baar Meta se milaan bhi hoga, taaki koi lead chhoot na jaye.

**Jab tak manzoori na mile:** pehle client ki Meta leads CSV se daal sakte hain. Import aaj bhi hai.

## 9. WhatsApp

### Kaise judega

- Har client ka **apna number**. BuzingBee ke number se client ke message nahi jayenge, warna ek client ki galti se sabka number band ho sakta hai.
- Aaj ka WhatsApp (authkey.io) sirf BuzingBee ke liye hai aur login code ke liye chalta rahega.
- Iske liye BuzingBee ko Meta ka **Tech Provider** banna hoga. Shuru mein 7 din mein 10 naye client jud sakte hain, poori jaanch ke baad 200.
- Client ko Meta mein apna payment lagana hoga, tabhi message jayenge.

### Owner panel se jodna (client kya karega)

1. CRM mein **"WhatsApp jodo"** dabayega
2. Meta ki window khulegi, apne Facebook se login karega
3. Apna business chunega ya naya banayega
4. Apna number daal kar OTP bharega
5. Window band, CRM mein "Juda hua" dikhega
6. WhatsApp Manager mein apna payment lagayega
7. Test message bhejega

Client ke paas ye hona chahiye: Facebook account, business ka naam aur pata, wo number jispar OTP aaye, aur card.

**Kya number WhatsApp Business app mein bhi chalega?** Haan, Meta ye deta hai. Sharten: app 2.24.17 ya naya ho, aur phone par app chalti rahe (kareeb 14 din band rahi to jod toot sakta hai). Broadcast list band ho jaati hai aur group ki chat CRM mein nahi aati. India ke liye alag se kuch likha nahi mila, isliye pehle apne number par jaanchenge.

### BuzingBee ko kya karna hai (ek hi baar)

Ye kaam aapko khud karne honge, kyunki account aur kaagaz aapke hain. Har step par main bataunga kya bharna hai.

| No. | Kaam | Kahan | Waqt |
|---|---|---|---|
| 1 | Dekhna ki business pehle se verified hai ya nahi. Authkey ke waqt ho chuka ho sakta hai | business.facebook.com, Settings, Security Center | 5 minute |
| 2 | Nahi hai to verification bharna: naam, pata, phone, email, website aur kaagaz | Wahi | Bharna 30 minute. Jawab 2 se 5 working din, kabhi 14 tak |
| 3 | Meta app banana, WhatsApp wala use case, business jodna | developers.facebook.com | 30 minute |
| 4 | App ka icon, category, privacy policy ka link | App settings | 15 minute |
| 5 | 2 chhoti video: (a) message bhejna aur phone par aana, (b) template banana | Screen recording | 1 ghanta |
| 6 | App Review: `whatsapp_business_messaging` aur `whatsapp_business_management` | App Review | Jawab 1 se 7 working din |
| 7 | App ID, configuration ID aur app secret server par daalna. **App secret chat ya WhatsApp par mat bhejna** | Server | 10 minute |

- Kaagaz par naam aur pata wahi ho jo website aur Meta par likha hai. Aam taur par GST certificate, Udyam ya company registration, aur bank statement ya bill chalte hain. Pakki list form mein dikhegi.
- App Review se pehle Meta kabhi-kabhi ID aur selfie bhi maangta hai.
- Video ke liye CRM taiyaar hona zaroori nahi. Meta apne WhatsApp Manager ki recording bhi maan leta hai. Isliye **arzi code se pehle ja sakti hai**.
- Yahi business verification aur app Meta leads mein bhi kaam aayenge. Leads ki permission alag se maangni hogi.

**Kul waqt:** sab theek raha to kareeb 1 se 3 hafte. Arzi wapas hui to 6 hafte tak. Meta apna pakka waqt nahi batata, ye doosri companies aur developers ke anubhav se hai. Har template ki manzoori mein 24 ghante tak lagte hain.

**Doosra raasta, Authkey ka reseller panel:** wo white label deta hai, par unki website par ye nahi likha ki hamara CRM client ka number jod sakta hai ya nahi. Isliye pehla raasta apna Tech Provider hi hai.

### Chat zaroori hai

Number CRM se judne ke baad customer ke jawab CRM mein aayenge. Isliye chat zaroori hai. **CRM mein ban gayi** (31 December 2026): WhatsApp > Messages, haath se text bhejna aur padhna. Asli Meta par jaanchna baaki. Abhi baaki: lead ke page par, phone app mein, photo aur file dekhna ya bhejna, naye message ki ghanti.

### Template kaun banayega

**Client khud** (31 December 2026 ko tay hua). CRM ke WhatsApp page par "New template" se banata hai, Meta jaanchta hai, aur status wahi dikhta hai. Role mein "templates" ki permission se tay hota hai ki team mein kaun bana ya hata sakta hai.

### Zaroori message (utility)

Taiyaar automation, client bas on/off karega aur text chunega:

| Kab | Message |
|---|---|
| Nayi lead aayi (ban gaya, 31 December 2026) | Enquiry mil gayi, hum call karenge |
| Call nahi uthi | Humne call kiya tha, kab baat karein? |
| Meeting tay hui | Tareekh, samay, jagah |
| Meeting se 1 din / 1 ghanta pehle | Yaad dilana |
| Lead ek stage par pahunchi | Client ka chuna hua message |
| Deal won | Dhanyavaad |

Pehle yahi list. "Khud ka automation banao" wala bada tool tab banega jab clients maangein.

### Offer wale message (marketing)

**Ban gaya** (31 December 2026): WhatsApp → Campaigns, sirf Grow plan mein. Asli bhejna BuzingBee ke Meta setup ke baad shuru hoga, tab tak plan mein "Soon". City se chunna aur kharche ka andaaza abhi nahi hai (Meta ka rate pakka nahi pata). **Publishing** (social media post) abhi bana nahi hai, isliye menu se hata diya (2 January 2027).

1. Leads chuno: stage, source, city, kab aayi
2. Meta se pass hua template chuno
3. CRM dikhata hai: kitne log, kitne hataye gaye (haan nahi kaha), andaaza kharcha
4. Test message apne number par
5. Abhi bhejo ya samay chuno (subah 9 se raat 8)
6. Report: gaya, mila, padha, jawab diya, STOP kiya

**Sakht niyam, inhe koi client band nahi kar sakta:**

- Sirf unhe jinhone WhatsApp ke liye **haan** kaha. Har lead par likha hoga kab aur kahan se haan ki
- Khareedi hui ya bina haan wali list par campaign nahi jayega
- STOP likhte hi offer band, hamesha ke liye
- Ek hi insaan ko hafte mein 2 se zyada offer nahi

Meta ka niyam saaf hai ki pehle ijazat honi chahiye. Tod diya to client ka number band ho sakta hai.

---

## 10. HR aur call recording

### HR

Aaj jo bana hai wahi: salary, incentive %, leave, week off, payslip. Bas har company ka alag hoga, aur payslip par client ka naam aur logo aayega. Salary ka paisa CRM se nahi jaata, client khud dega aur "paid" lagayega.

### Call recording: sabse bada khatra

App aaj do tareeke se recording leti hai:

| Tareeka | Client ko de sakte hain? |
|---|---|
| **1. Phone ka apna recorder.** Phone record karta hai, app file utha leti hai | **Haan.** Par sirf un phones mein jo call record karke file bachate hain |
| **2. App ka apna recorder** (Accessibility se) | **Nahi.** Google Play iski saaf manaahi karta hai, aur isi wajah se Play Protect install rokta hai |

**Isliye:**

- Client wali app mein sirf tareeka 1
- Bechte waqt saaf bolein: "Recording phone ke model par nirbhar hai." Har phone mein recording ka vaada mat karein
- Pehle 5-6 aam phones par jaanch kar ek list banayein: kin mein chalti hai
- Recording 90 din baad apne aap delete
- Har company ke liye recording ka alag on/off

**App kaise milegi:** shuru mein aaj wala link (`api.buzingbee.com/app`). Play Store ke liye baad mein koshish karenge. Call log padhne ki permission Google sirf kuch tarah ki apps ko deta hai, isliye pass hona pakka nahi hai.

**Location:** app location bhi leti hai. Client ke liye ye shuru mein band rahegi. Client chahe to on kare, aur telecaller ko pata ho.

---

## 11. Kanoon aur kagaz

Vakil se banwana hai. Main text ka kachcha roop likh sakta hun, par aakhri baat vakil ki.

1. **Client ke saath agreement:** data client ka hai, BuzingBee sirf sambhalta hai. Customer se ijazat lena client ki zimmedari
2. **Telecaller ki ijazat:** app mein pehle se hai. Usme client ki company ka naam aana chahiye
3. **Customer ko batana ki call record hoti hai:** client ki zimmedari, agreement mein likha ho
4. **Privacy policy:** CRM, Meta, Google aur WhatsApp ka hissa. CRM, WhatsApp, Meta leads aur data delete ka kachcha roop website par likha hai (31 December 2026), Terms mein bhi; vakil ko dikhana baaki. Google leads banne par jodna hai
5. **Refund ka niyam:** CRM ke liye alag se likhna hai (hissa 2). Website ki Refund Policy abhi kehti hai ki 3 aur 12 mahine wale plans mein bache mahino ka paisa nahi milta. CRM ka niyam usse ulta hai, isliye dono ek saath likhe hone chahiye. Vakil se pakka karein
6. **DPDP kanoon:** bade niyam kareeb 13 May 2027 se lagenge. Ijazat, data delete aur data leak ki khabar ka intezaam usse pehle hona chahiye

---

## 12. Kaam ka kram

| Kadam | Kaam | Size | Kab khatam maanenge |
|---|---|---|---|
| **0** | Meta par arzi, faisle, kagaz | Aapka kaam | Meta business verification jama |
| **1** | Har company ka data alag | Bada | Company A ka user kisi bhi raaste se company B ka kuch na dekh paaye |
| **2** | Portals, roles, custom role | Bada | Upar ki permission list ki har line par jaanch pass |
| **3** | BuzingBee ka Super admin: company, plan, payment | Beech | Aap khud ek company bana kar chala sako |
| **4** | App client ke liye | Beech | Naye phone par bina rukawat install |
| | **→ Yahan pehla client de sakte hain** | | |
| **5** | Google leads, lead baantna | Chhota | Google ka test lead aa jaye |
| **6** | Meta leads | Beech | Asli ad ki lead aa jaye |
| **7** | WhatsApp: jodna, chat, utility | Bada | Nayi lead par message jaye aur jawab dikhe |
| **8** | WhatsApp marketing | Beech | STOP karne wale ko dobara na jaye |
| **9** | Khud sign up, online payment, naye plans | Beech | Jab 5-10 client ho jayein |

- Kadam 1 se pehle kisi client ko login **nahi** dena. Aaj sab data ek saath hai.
- Har kadam pehle BuzingBee ki apni team chalayegi, phir client.
- Tareekh isliye nahi likhi ki Meta ki manzoori hamare haath mein nahi hai.
- **31 December 2026 se pehle:** authkey.io se puchna hai ki BuzingBee ka WhatsApp account rupaye (INR) mein hai ya nahi. Meta ke page ke hisaab se India ke jin accounts ko INR mein aana hai aur wo nahi aaye, unke message 1 January 2027 se nahi jayenge. Hamara login code bhi isi se jaata hai.

### Ab tak kya bana (30 December)

Code likha ja chuka hai aur nakli data par poora chala kar dekha hai. **Live par abhi kuch nahi gaya.**

| Kadam | Haalat |
|---|---|
| **1** | Bana. Do company bana kar 659 baar doosri company ka data maanga, ek baar bhi nahi mila. `npm test` mein juda hai |
| **2** | Kaafi had tak. Custom role, har page ke Create/Read/Update/Delete ke saath (34 permission), aur BuzingBee ke panel mein bhi (59). Export alag se, number chhupana, Team Leader aur owner badalna baaki |
| **3** | Bana. Trial, Startup plan, bill, paid likhna, rokna |
| **4 se 9** | Baaki. Tab tak telecaller ko BuzingBee naam wali app hi milegi |

CRM ka code apne alag folder mein hai: `CRM/`. Ye `AdminPanel/` se koi file nahi leta, sirf API (`Backend/`) dono ki ek hai. Address ek hi hai: `crm.buzingbee.com`. Companies ki onboarding, bills aur unka analytics `AdminPanel/src/pages/companies/` mein hai, sirf Super admin ke liye.

**Analytics bhi ban gaya:**

- **CRM:** nayi leads, calls, kitni uthi, deals; leads kahan se aayi aur kahan tak pahunchi; call karne ka sahi samay; kisne kya kiya. "All leads" wale poori company dekhte hain, baaki sirf apna.
- **super.buzingbee.com, "CRM":** har mahine ki plan income, paisa kab aaya, nayi companies, kaun kitna use karta hai aur kaun 7 din se chup hai.
- **BuzingBee ka admin panel:** website ke visitors, enquiries aur kitne client bane.

Jo plan se alag bana:

- Ek email poore CRM mein ek hi baar chalega. Mobile number do company mein ho sakta hai, tab sign-in par company poochhi jaati hai.
- **BuzingBee khud CRM chalaye to wo bhi client hai** (30 December ko aapne bola). "Own use" plan hata diya. Onboarding mein "This is our own company" tick karo: naya owner login, khaali CRM, aam Startup plan ka bill, aur har bill apne aap "Cash se paid". Free trial nahi milta.
- BuzingBee ka office (admin panel ke log, website ki leads) kisi client mein nahi gina jaata: na CRM app mein, na Clients ki list, bills ya analytics mein.
- Pehla client onboard hote hi purana data BuzingBee ke office ke naam hota hai aur database ke do index badalte hain. Isliye live par usse pehle backup.
- `CompanyPayment` ki jagah `CompanyBill`: ek bill, uspar paid ki tareekh. Refund ka hisaab abhi nahi bana.
- Har bill ka apna invoice number hai: `CRM-2026-0001`, har saal 0001 se (Finance ke `INV-` se alag). Client ka owner use CRM ke Plan & billing page par dekhta aur PDF mein download karta hai, aur apna GSTIN aur pata khud bharta hai.
- BuzingBee ka GSTIN, UPI aur bank Super admin ke Settings, Company se aate hain. GSTIN bharne par kaagaz par "Tax invoice" aur CGST/SGST ya IGST likha aata hai; khaali ho to sirf "Invoice" aur "GST 18%".
- Super admin mein CRM ka Home aur Companies ek hi page hai.
- WhatsApp setup ka bill ban sakta hai, par WhatsApp Kadam 7 mein aayega. Tab tak ye mat bechna.

Live karne se pehle: `CRM/` ka apna container (uska `Dockerfile`), `crm.buzingbee.com` ka DNS aur SSL usi container par (abhi wo AdminPanel par jaata hai, wahan se hatana hai), aur `CORS_ORIGINS` mein ye address. `admin.crm` aur `team.crm` chahiye to wo bhi isi container par. `super.buzingbee.com` pehle se hai, uske liye bas AdminPanel ka naya build.

BuzingBee ke AdminPanel se Sales (Leads, Reports, Telecallers, Phones) har role ke liye hata diya gaya hai, server se bhi. Purani leads BuzingBee ke apne CRM account mein `Backend/utils/leadsToOwnCrm.js` se jaati hain (pehle bina `--apply` ke ginti). Website ki nayi enquiry seedhe wahi lead banti hai. Isliye **Backend, AdminPanel aur CRM ek saath live karein**, aur live karne ke baad script ek baar phir chalayein: beech mein aayi leads bhi chali jayengi.

### Payment

Shuru mein aap UPI ya bank se lenge aur super.buzingbee.com ke Bills mein likhenge. Apne client ka bill aaj wale Finance se ban jayega. Online aur apne aap katne wala payment Kadam 9 mein. UPI Autopay se ₹15,000 tak bina baar-baar PIN ke kat sakta hai. 12 mahine wala ₹18,000 usse upar hai, isliye usme har baar manzoori lagegi.

---

## 13. Pakke faisle (30 December)

| Baat | Faisla |
|---|---|
| Plan | Startup, Boost Up, Grow (31 December). Daam aur limit hissa 2 mein |
| Office ke login | Startup: owner + 2 log. Boost Up 5, Grow 10 |
| Plan se upar telecaller | ₹500 har telecaller, ya bada plan |
| GST | Alag se |
| Plan mein features | Aaj ke sab teeno mein. Automation Boost Up se, Campaigns Grow mein (dono abhi "Soon") |
| Free trial | 7 din, badha kar 30 din tak |
| Telecaller setup | ₹1,800 |
| WhatsApp setup | ₹1,800 |
| WhatsApp template | ₹2,000 har template. BuzingBee ki team banayegi |
| Refund | Pehle 3 mahine nahi. Uske baad bache hue mahino ka |
| Support | Somvaar se Shanivaar, office ke samay |

**Baaki:** refund ka hisaab kis daam se hoga (hissa 2), aur vakil ki jaanch.

---

## 14. Developer ke liye

### Aaj code mein kya hai

- Kisi model mein company nahi hai. Manager ki leads ka filter `{}` hai, yaani poora database (`leadScope` aur `callScope`, `Backend/controllers/mobileController.js`).
- CRM ke hisse mein kareeb 130 database query, poore Backend mein kareeb 330.
- `role === "super"` har rok paar kar jaata hai, aur `SUPER_EMAIL` se juda hai (`Backend/models/Admin.js`).
- `username`, `email`, `leadId`, `Settings.key` aur `Counter.key` poore database mein unique hain. Yaani do companies mein "Rahul" naam ka user nahi ban sakta.
- `stageCache` (`leadOptions.js`), WhatsApp `overrides` (`whatsappOtp.js`) aur SMTP `settings` (`mailService.js`) poore server mein ek hi hain.
- BuzingBee ka panel address ka pehla hissa dekh kar portal chunta hai (`AdminPanel/src/services/api.js`), isliye wo `admin.crm` ko "admin" samjhega. CRM ka apna app hai (`CRM/src/services/api.js`), wahan ye theek hai.

### Kadam 1: company alag karna

1. `Company` model. BuzingBee ka office usme nahi hai (`HOME_ID`, `Backend/utils/tenant.js`).
2. In models mein `company`: Admin, Lead, CallRecord, CallTask, Recording, Device, Leave, Payslip, Settings, Counter, AuditLog.
3. **Ek jagah rok:** Mongoose plugin aur Node ka `AsyncLocalStorage`. `protectAdmin` company set karega, plugin har find, update, delete, count, distinct aur aggregate mein `company` khud jodega. **Company set nahi hai to query fail hogi**, khaali filter se nahi chalegi. 130 jagah haath se likhne mein ek bhi chhoot gayi to data leak hai.
4. CRM ke code mein `$lookup`, `bulkWrite`, `insertMany` aur seedha `.collection` abhi nahi hain, isliye plugin se bachne ka raasta nahi. Naya aaye to CI rokega.
5. Bina company ke sirf ye chalenge, naam lekar: login mein user dhoondhna, Super admin ki companies ki list, aur background kaam jo company-company karke chalega.
6. Unique index: `{company, email}`, `{company, username}`, `{company, leadId}`, `{company, key}`.
7. Company hamesha login se. Request ke body, query ya address se kabhi nahi. Isliye purani app (1.0.3) bina badle chalegi.
8. Recording ka naya raasta: `recordings/<company>/<admin>/<call>`. Purani files wahin rahengi.
9. `stageCache` company ke hisaab se.

**Purana data:** pehle backup, phir copy par chala kar ginti milana, phir live par. Live database par chalane se pehle alag se poochunga.

**Jaanch:** ek `companyIsolation.check.js` jo do company banaye aur CRM ke har route par A ke token se B ki id maange. Har jagah 404. Ye `npm test` mein judega, isliye CI mein har baar chalega.

### Kadam 2: roles

- `Role`: company, name, portal (`admin` / `team`), permissions (list), leadScope (`own` / `team` / `all`), system.
- `Admin` mein `role` ki jagah company ke user ke liye `roleId`, aur Team Leader ke liye `reportsTo`.
- Aaj ka `can()` aur `requireAccess()` hi rahega, bas permission `Role` se aayegi. Aaj ke `FEATURES` naye naamon se jud jayenge.
- Export abhi sirf browser mein banta hai (`leadCsv.js`). Permission aur log ke liye server ka route chahiye.
- Number chhupana server par, warna browser mein dikh jayega.
- Portal: address ke pehle do hisse dekhna. API ka address aur `CORS_ORIGINS` mein do naye address. `*.buzingbee.com` ka SSL `admin.crm.buzingbee.com` par nahi chalta, isliye dono ka certificate alag.

### Kadam 3: companies, plan aur bill (AdminPanel)

- `Company`: status (`trial`, `active`, `due`, `readonly`, `closed`), plan, seats, renewsAt, us waqt ka daam.
- `CompanyPayment`: amount, months, method, reference, kisne likha.
- Plan ki list ek file mein. Badalne ka page tab banega jab doosra plan aaye. Purane client ka daam company par likha hoga, isliye naye daam se nahi badlega.
- Aaj ka Finance `one-time`, `monthly`, `yearly` jaanta hai. 3 aur 6 mahine ka bill one-time banega.
- Start ki seema: 5 telecaller aur 3 office login. Super admin se company ke liye telecaller ki seema badhegi, har extra ₹500/month. Telecaller ki ginti `createTelecaller` aur `setTelecaller` mein, office login ki ginti user banane aur role badalne par. Hataye hue log nahi gine jaate.
- Trial: status `trial`, 7 se 30 din. Server 7 se kam ya 30 se zyada na maane. Sirf Super admin se, ek company ko ek hi baar.
- `CompanyPayment` mein type: plan, extra telecaller, telecaller setup, WhatsApp setup, template, refund.

### Kadam 5 se 8

- `Integration`: company, type, token (aaj wale `SETTINGS_ENCRYPTION_KEY` se lock), haalat, aakhri lead, aakhri error.
- `POST /api/hooks/google/:id`: `google_key` jaanchna, `lead_id` se do baar rokna, `is_test` alag, theek hone par 200 aur `{}`.
- `POST /api/hooks/meta`: Meta ka signature jaanchna, `page_id` se company dhoondhna, pehle save phir jawab, lead baad mein uthana.
- WhatsApp: Embedded Signup v4 (v2 aur v3 15 October 2026 ko band ho gaye). Facebook Login for Business ki configuration, sirf HTTPS domain `crm.buzingbee.com`. Browser se `code` milta hai jo 5 minute chalta hai. Server: code se business token, phir `POST /<WABA_ID>/subscribed_apps`, phir `POST /<PHONE_NUMBER_ID>/register` (6 ank ka PIN). Token lock karke rakhna, uski expiry par nazar aur owner ko dobara jodne ki khabar.
- **Meta wallet** (31 December 2026; header se abhi ke liye hataya hua, hisaab peeche chalta rehta hai): Meta balance API se nahi deta, isliye client Meta wala balance likhta hai aur har charged message ka daam GST ke saath ghatta hai. India ke rate `Backend/services/whatsappWallet.js` mein haath se likhe hain; Meta badle to wahan badalna. Doosre deshon ke message sirf gine jaate hain.
- Business app wala number: `whatsapp_business_app_onboarding`. Purani chat aur contacts 24 ghante ke andar aur ek hi baar aate hain.
- `WaTemplate`, `WaRule`, `WaMessage`, `WaCampaign`. Bhejne ki line database mein, aaj ka har minute wala scheduler chalayega. Do server hue to ek message do baar na jaye, isliye pehle claim phir bhejna.
- Lead baantna: aaj ka `pickOwner` (sabse kam khuli leads), usme leave ki jaanch jodna.

---

## 15. Sabse bade khatre

| Khatra | Bachav |
|---|---|
| Ek client ko doosre ka data dikh jaye | Ek jagah rok, har route ki jaanch, Kadam 1 se pehle koi client nahi |
| Meta manzoori na de ya der kare | Arzi abhi. Tab tak Google aur CSV |
| App install na ho | Client wali app se Accessibility recorder hatana |
| Recording har phone mein na chale | Phones ki list, saaf vaada |
| Client spam bheje, number band ho | Client ka apna number, haan ke bina campaign nahi |
| 5 telecaller ka plan kam padne lage | Extra telecaller ₹500, phir bada plan |
| Server ek baar mein sabke liye band ho | Rozana backup, aur client badhne se pehle wapas laane ki jaanch |

---

## Sources

- Daam: [TeleCRM](https://telecrm.in/leadsquared-alternative), [NeoDove](https://neodove.com/pricing/), [Bigin](https://www.bigin.com/articles/bigin-india-pricing-clarification.html), [WhatsApp ke daam, MyOperator](https://myoperator.com/blog/whatsapp-business-api-pricing-india-2026)
- WhatsApp: [Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), [Policy](https://whatsappbusiness.com/policy/), [Client jodna](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview.md), [Tech Provider banna](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers), [Business app wala number](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/), [Verification ka waqt, Infobip](https://www.infobip.com/docs/whatsapp/tech-provider-program/setup-and-integration.md)
- Leads: [Meta webhook](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lead-ads/quickstart/webhooks-integration.md), [Meta permissions](https://developers.facebook.com/docs/permissions), [Google webhook](https://developers.google.com/google-ads/webhook/docs/implementation)
- App: [Play Store, Accessibility aur recording](https://support.google.com/googleplay/android-developer/answer/16558241?hl=en), [Play Store, call log](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en)
- Kanoon aur payment: [DPDP](https://www.barandbench.com/law-firms/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025), [UPI Autopay](https://razorpay.com/blog/upi-autopay-vs-card-e-mandates/)

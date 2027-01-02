# Design: Admin aur CRM ka ek jaisa look

Yeh file `AdminPanel/` (super, admin, team) aur `CRM/` (crm.) dono ke liye
hai. **Koi bhi screen badalne ya nayi banane se pehle isko padho.** Kuch naya tay ho to yahin
likho, taaki dono apps saath badlein.

Teen baatein sabse upar: **saaf, simple, premium.** Kam cheezein, zyada jagah, ek hi tarah ke card.

## 1. Golai (corners)

Sirf teen size hain, dono apps mein:

| Cheez | Golai | `sx` mein | Kahan |
|---|---|---|---|
| **Card** | 12px | `borderRadius: 1.5` | Card, box, popup, menu, alert, chart ka tooltip, photo, chunne wale tile |
| **Control** | 8px | `borderRadius: 1` | Button, input, sidebar ki line, tab wala switch, icon ka chaukor dabba |
| **Badge** | 6px | `borderRadius: 0.75` | Status, stage, Hot/Warm/Cold, ginti (50), chhota tag, tooltip |

Inke alawa:

- **Gol** (`"50%"`): photo/naam ka gola, dot, card ke heading ka icon.
- **Poora gol** (`999`): sirf bharne wali patti (progress bar). Button ya badge kabhi nahi.
- **Seedha** (`0`): jo kinare se kinare tak hai: Leads page, side se khulne wala panel, card ke andar ki table.
- Chart ke bar ka khula sira 4px.
- Ek line mein badge ke saath chhota button ho (lead panel ka Follow-up), to wo bhi 6px.

`Paper`, `Dialog`, `Menu`, `Button`, `Chip`, `TextField`, `Alert` ko golai `theme.js` se apne aap
milti hai, wahan `borderRadius` mat likho. Koi aur size likhoge to `npm run lint` rok dega.

Bill aur salary slip (PDF) chhapne wale kaagaz hain, unka apna naap hai. WhatsApp preview ka phone (`PhoneBubble`) ek tasveer hai, uski golai asli phone jaisi hai.

## 2. Card

- Safed, 1px halki border, bahut halki chhaya. Rang ya gehri chhaya nahi.
- Andar ki jagah 16px (`p: 2`). Lambe form mein 24px (`p: 3`).
- Do card ke beech 12px (`gap: 1.5`).
- Heading 18px, neeche ek chhoti line 14px, daayin taraf ek hi kaam ka button.
- **CRM mein number wale rangeen card nahi** (31 December 2026 ko hataye; AdminPanel mein `SummaryCard` + `SummaryRow` hi rahenge). Jo number table ya chart mein dikhta hai use dobara mat dikhao.
  Poore samay ka jod chart ke naam ke neeche (`hint`); jo aur kahin nahi hai wo `Totals` se ek saadi line mein (`components/common.jsx`).
  Pehle se tulna aise likho: "2 before".

## 3. Badge

- Halka rang peeche, usi rang ka gehra text. Bhara hua gehra rang nahi.
- **Stage ka rang ek hi jagah se:** `stageColor()` (`CRM/src/pages/crm/pipelineStages.js`). Board, table,
  funnel, lead panel aur Leads ka stage filter sab wahi lete hain.
- **Stage hamesha arrow mein dikhta hai:** lead panel (`StageFlow`), Leads page ka filter (`StageFilter`) aur Board, teeno
  mein ek hi shakal. Filter mein "Leads" (sab) ke baad har stage apni ginti ke saath: stage ka halka rang peeche, usi rang ka naam,
  aur icon safed chhote dabbe mein (`StageIcon`, Board mein bhi wahi). Chuna hua poora bhara; dobara dabao to saari leads.
  Har koi arrow ko kheenchkar jagah badal sakta hai ya teen dot se **Remove** kar sakta hai; usi menu mein sirf wo stage dikhte hain jo row mein nahi hain, **+ Add** ke saath; ye sirf usi ke browser mein
  badalta hai, stage aur leads wahi rehte hain. Stage ka alag dropdown mat banao; "To call today", "Upcoming" jaise view **Follow-up** filter mein hain.
- **Lead panel ke arrow:** jahan tak lead pahunchi hai wo bhare hue; baaki ka background safed (`#fff`), kinare par usi stage ke rang ke dots. Lost bhi aakhri arrow hai
  (dabane par wajah poochta hai), alag "Mark lost" button nahi.
- **Aag wala icon** (`LeadMarks`) sirf us lead par jo aaj aayi ho aur jiska Interest level High ho.
- Rang ke saath hamesha shabd ho, sirf rang se baat mat samjhao.

## 4. Button aur input

- **CRM mein input ka hint** (kya likhna hai) box ke neeche nahi, box ke andar laal **i** icon mein: `components/TextField.jsx` (MUI ka `TextField` seedha nahi, eslint rokta hai) aur `DateField` ka `helperText`. Button ke paas `Hint`. Neeche sirf galti (`error`) likhi jaati hai.
- Oonchai: ek row ki har cheez **40px** (button, filter, search, icon button, Table/Board aur tab, stage ke arrow); chhota 32px, bada 46px. Icon 18px, `lucide-react` se; company ka logo (Meta) `react-icons/fa6` se.
- **Delete / Remove** ke saath hamesha dustbin icon (`Trash2`), aur jo turant hat jaye wo pehle poochta hai (`confirm` from `Feedback.jsx`; popup ke button mein icon apne aap aata hai). Jo Save dabane par hi hatega, wo nahi poochta.
- Ek jagah par ek hi bhara hua button, baaki border wale.
- Leads ka Table/Board switch alag rang mein hai taaki nazar pade: chuna hua bhara hua, neela `#2563eb`, safed text. Baaki switch (7 days / 30 days jaise) safed hi rahenge.
- Refresh button nahi. Page khud taaza rehta hai.
- Phone par do button ek line mein tang lagein to sirf zaroori wala dikhao.

## 5. Rang aur font

| | AdminPanel | CRM |
|---|---|---|
| Main button | Peela `#ffc903` | Honey `#f5a623` |
| Doosra rang | Violet `#7e40fa` | Neela `#3b82f6` |
| Text | `#111827` | Gehra brown `#2b1b17` |
| Sidebar | Safed | Safed |
| Sidebar mein khula page (`CHOSEN`) | `#fef2ca`, text `#854d0e` | `#fef1db`, text `#8a4b00` |
| Page | `#fcfbfe` | `#fbfaf9` |
| Font | Roboto | General Sans |

**CRM mein bold kahin nahi** (premium look): heading, number, button, bill, salary slip, sab zyada se zyada `fontWeight: 500`.
600 ya 700 mat likho. Bada-chhota naap se dikhao, motai se nahi.

Hara `#059669` = achha, laal `#dc2626` = galat ya der, narangi `#d97706` = dhyan do. Dono mein ek hi.

Rang alag hain, **par naap, golai, jagah aur card ek hi hain.**

## 6. Page

- Kinare ki jagah 10px. Leads page (CRM) par 0.
- **Button card ke header mein, uske upar akela kabhi nahi.** List wale card ki pehli row (`TableToolbar`, dono apps ke `components/common.jsx`) mein sab ek line mein:
  baayin taraf filter (filter na ho to list ka naam, jaise "All clients"), phir search, sabse daayin taraf button (`action`). Phone par button sabse pehle, naam ke bagal mein.
- **Privacy policy, Terms, Delete my data:** Settings page par, naam ke menu mein nahi (login page par neeche chhote link rehte hain).
- **Poore page ke tab** (Campaigns, Reports) card ke upar: tab baayin taraf, button aur filter daayin taraf. Tab sirf neeche ki table badle (Team, kisi ka wallet) to wo bhi card ke header mein.
  Sab 40px oonche (tab ki oonchai `theme.js` mein hai).
- Page ke andar bada heading nahi. Kahan hain, wo sidebar aur upar ka header batata hai.
- Page ke upar samjhane wali khaali line nahi ("Compared with the 30 days before" jaisi). Sirf wahi jo kaam ki ginti ho.
- **Pehle table, phir analytics.**
- Nayi lead hamesha sabse upar.
- Poori chaudai wali chetavni ki patti nahi: ginti chhote button ya badge mein.
- Page aur popup halke se upar aate hain (`rise`, `theme.js`).
- **CRM mein animation** (`motion/react`, yaani Framer Motion, aur `components/reactbits`): ginti 0 se chadhti hai (`CountUp`), dashboard ke card ek ke baad ek aate hain aur mouse ke saath halki roshni (`SpotlightCard`), funnel, tour aur WhatsApp ke steps. 0.5 second se chhota, ek baar, aur sirf jahan kuch badla ho; tables aur forms mein nahi. Jise kam movement chahiye (`reducedMotion="user"`) use nahi dikhta. React Bits ka naya component us ki site se `reactbits/` mein copy karo.

## 7. Sidebar, header, logo

- **Sidebar dono apps mein ek hi file hai:** `components/Sidebar.jsx`. Ek mein badlo to doosre mein copy karo.
- Safed sidebar, 240px. Pages group mein, har group ke beech patli line aur chhota grey naam (ek page wale group ka naam nahi). Khula page halke brand rang par.
- **Ghanti** (`CRM/src/components/NotificationBell.jsx`) header mein profile ke baayein, har role ko. Laal ginti = nayi khabar; sirf laal dot = kuch baaki hai.
  Andar do hisse: **To do** (abhi jo baaki hai: aaj ke follow-up, kisi ko na di hui lead, chhutti ki request, band phone, WhatsApp/Meta ki dikkat, plan; kaam hote hi khud hat jaata hai)
  aur **Latest** (nayi lead mili, call karne ko kaha, chhutti ka jawab; 30 din). Kisko kya dikhe wo server role se tay karta hai (`Backend/services/notices.js`): telecaller ko sirf apna.
  Khabar dabate hi khulti hai aur list se hat jaati hai; **Clear all** se saari. To do sirf kaam hone par hatta hai. AdminPanel ki ghanti mein bhi yahi.
  Nayi khabar jodni ho to `tell()` se bhejo, wahi phone app par bhi jaati hai.
- Band/kholne ka gol button sidebar ke kinare par. Phone par menu button se khulta hai.
- **CRM ki settings seedhe sidebar mein** hain, "CRM settings" group (Lead fields, Lead stages, Call outcomes, Products, Sources & industries). Ye group **band rehta hai** (`folded`), dabane par khulta hai, aur uska koi page khula ho to apne aap khula. **Account** (Team, Plan & billing) menu ke sabse neeche (`bottom`), wo bhi band rehta hai. Settings page ke andar alag menu nahi: har hisse ka naam aur ek line baayin taraf, uska card daayin taraf (`Section`, `SettingsPage.jsx`): Profile, Company logo, Sign-in, Appearance, Help & support, Policies. Support ka message AdminPanel ke Enquiries > Support mein aata hai.
- **Paanchon CRM settings page ek hi hissaon se bane hain** (`CRM/src/pages/settings/crmShared.jsx`): `Card` aur uske andar line (`Row`, `OptionRows`). Naam wahi line mein
  likhkar badlo (pencil bhi wahi le jati hai), dots se khiskao, aankh = Hide / Show, dustbin = Delete, taala = CRM ko chahiye. "Archive", "Retire" jaise alag shabd nahi.
  **Add wala box list mein sabse upar**, naya bhi sabse upar aata hai (sirf stages mein neeche, kyunki wahan kram chalta hai). Jis par lead ho use delete karo to dialog poochta hai ki
  un leads par ab kya lage. Field ki line mein hi Required / Optional.
- **Product ke log** gol icon mein, jaise Leads table mein. Dabao to list, jitne chaho tick karo; us product ki nayi lead unhe baari-baari jati hai.
  Kuch badle tabhi neeche **Save bar** aata hai; bina save kiye page chhodo to poochta hai.
- **WhatsApp ka apna group** (CRM), "CRM settings" ki tarah band rehta hai (`folded`), uska koi page khula ho to khud khulta hai: Channels, Messages, Templates, Template library, Campaigns, Automation. **Communications** mein sirf Meta leads. Jo page abhi bana nahi uski row halki, chhote "Soon" badge ke saath (`soon: true`), dabane par kuch nahi khulta.
- **Sidebar ke icon rangeen:** har page ka apna rang (`ICON_COLORS`, `Sidebar.jsx`, dono app mein ek), WhatsApp hara, Meta neela. Naam ka rang nahi badalta; "Soon" wala icon feeka. Naya page jodo to uska rang wahin likho.
- Sidebar mein neeche: Settings (apna profile), har role ke liye. App download AdminPanel mein sabko, CRM mein sirf telecaller ko (owner aur admin ko nahi). Sidebar band ho sakta hai, tab sirf icon.
- Profile upar header mein, sidebar mein nahi.
- **Meta wallet** (1 January 2027 se header se hataya hua hai, abhi ke liye; `MetaWallet.jsx` rakha hai. Header mein tha, `whatsapp.update` wale ko): "About ₹850 left", phone par "~₹850". Meta asli balance kisi app ko nahi batata, isliye ye andaza hai: "About" kabhi mat hatao. ₹100 se kam par laal.
- **BuzingBee ka logo har panel mein.** Sidebar band ho to bee.
- CRM ke header mein client ka logo. Na ho to company ka naam. Logo Super admin daalta hai, ya client ka Owner khud: Settings > Company logo (`LogoField.jsx`).

## 7a. Light aur dark (sirf CRM)
- Upar ghanti ke bagal wale chaand/suraj button se badalta hai (`ThemeButton.jsx`), pehli baar light. Pasand usi browser mein rehti hai.
- Page mein seedha rang (`#fff`, `#fafafa`) mat likho, warna dark mein kharab dikhega: `background.paper`, `text.secondary`, `divider`, ya `theme.js` ke `OURS` se `var(--soft)`, `var(--red-bg)`.
- Stage jaisa apna rang: peeche `color-mix(... var(--mix-bg))`, shabd `var(--mix-ink)`.
- BuzingBee ka logo dark mein apne dark wale roop mein (`/buzingbee-logo-dark.webp`, `BrandMark`).
- Bill, salary slip, website form ka preview aur phone ki tasveer hamesha light: us box par `data-mui-color-scheme="light"`.

## 8. Table aur chart

- **Koi column dab kar kate nahi:** zyada column hon to table side mein scroll hoti hai. "Bachi hui jagah" lene wale column ko `minWidth` do (jaise Leads ka "Last activity").
- **Leads table ke column ki chaudai** har koi khud badalta hai: column ke naam ke daayein kinare ko kheencho, do baar dabao to apni chaudai par wapas (`Grip`, `LeadTable.jsx`).
- **Lead kiske paas hai:** table mein sirf gol icon (`PersonIcons`, `pages/crm/Assigned.jsx`), naam mouse rakhne par. Ek hi vyakti ho to uske paas "+" (doosra jodne ke liye). Icon mein naam ke do akshar (Ritik modak = RM),
  pehla brand rang, doosra gehra brown. Dene ka menu ek hi hai (`AssignMenu`), table aur lead panel dono mein: ek ya do log, tick karke. Lead dono ko dikhti hai;
  report, won aur incentive ki ginti sirf pehle (Main) ki.
- **Arrow ki ginti** icon jaise safed chhote dabbe mein. Arrow screen se zyada hon to row khisakti hai: mouse ka wheel (`useWheelSlide`, Board bhi yahi), swipe, ya kinare ka gol button (`More`), jo sirf tab dikhta hai jab us taraf aur stage hon.
- **Dashboard** (`Dashboard.jsx`, CRM ka pehla page, sidebar mein sabse upar): aaj ke 5 ek jaise number cards (dabane par Leads), phir graph: khuli leads stage ke hisaab se (`RingPanel`, stage ke apne rang) aur WhatsApp campaigns, phir samay wale graph (`Analytics.jsx`, sirf `reports.read` wale ko). Leads ki table yahan nahi, wo Leads page par. Analytics ka alag page nahi. Header ke **Customize** button (sirf is page par) se har koi apna Dashboard khud sajata hai (widget jodo, hatao, khiskao, size Small / Medium / Large; `DashboardWidgets.jsx`). Graph: ek row mein 3, 2 ya 1, Owner poori team ka default bhi bana sakta hai. Naya widget: naam `crmAnalyticsController.js` ki list mein aur `Dashboard.jsx` ke `all` aur `ABOUT` mein.
- **Integrations** (sidebar category: Forms aur API; `Integrations.jsx`, lead settings badalne wale ko). Dono mein har entry ka lead source aur industry chunte hain; Koi tayyar sawaal nahi: sirf naam aur mobile pehle se, baaki client khud banata hai. Naya form khaali khulta hai (example sirf halke placeholder mein); Save par server saari galtiyan ek saath batata hai, har ek apne box ke neeche, aur pehli galti par pahunchata hai. API: JSON bhejne ka pata, "How to send" popup. Forms: website forms ki table, "New form" builder (`integrations/FormBuilder.jsx`: apne sawaal aur lead fields jodo, naam badlo, zaroori chuno, drag se order, daayein preview), "Get code" popup (page ke andar iframe, link, apna HTML; har ek ke saath Copy). Website par dikhne wala form Backend ka saada HTML hai (`services/webForms.js`), bina JavaScript, form ke apne button rang ke saath.
- **Spend** (`Spend.jsx`, `whatsapp.update` wale ko): mahine ki table, din-wise (bheje, Meta ne charge kiye, campaigns par, rakam), upar ek line mein jod, neeche din-wise chart. "About" wali baat hint mein rahe: asli bill Meta ka hai.
- **Chat mein button:** paperclip ke paas button wala icon; 1 se 10 jawab (20 akshar), 3 tak button, zyada ho to WhatsApp par list. Bubble mein message ke neeche safed line mein. File aur button ek saath nahi.
- **Chat mein photo aur PDF** (`ChatFile.jsx`): likhne wale dabbe ke baayin taraf paperclip (JPG/PNG 5 MB, PDF 16 MB), chuni file upar ek line mein aur likha hua uska caption. Photo bubble mein 240px chaudi, dabane par badi; PDF naam wali line, dabane par download. File sirf hamare server se milti hai (`/crm/whatsapp/messages/:id/file`), uska R2 ya Meta ka pata browser ko nahi jata.
- **Automation** (`AutoMessage.jsx`): do card upar-neeche, ek jaise: "naye lead ko message" aur "follow-up ke din message" (sirf Utility template). Har card par On / Off, aur template na ho to taiyar message ka namoona.
- **Leads ke apne arrow:** stage ke arrow ke teen dot se "Today's leads", "Assigned today" jodo ya "Create your own" se naya banao. Yeh slate `#475569` rang ke hain
  (stage ka rang kabhi nahi), sirf banane wale ko dikhte hain aur uske account mein save hote hain (`leadView`). "Leads" arrow hata do to line ka pehla arrow khud khulta hai.
- **ID hamesha pehla column** (Lead ID, WID, Number ID, Employee ID, Invoice), halke grey mein, dono apps mein. Phone ke card mein naam upar, ID uske theek neeche. Jis cheez ka apna ID nahi hai uske liye naya ID column mat banao.
- Table: `DataTable`. Phone par wahi lines card ban jaati hain.
- Table ke upar: **pehle filter, sabse aakhir mein search.** Uske baad sirf button (Columns, Table/Board, naya jodna).
  **Columns aur Import / Export sirf icon hain**, naam mouse le jaane par dikhta hai (`title` aur `aria-label` dono do).
- **Telecaller office walon ke saath kabhi mile hue nahi dikhte** (`isTelecaller()`, `services/api.js`):
  - Finance, Users, Permissions jaisi list mein telecaller aate hi nahi (`adminAPI.listOffice()`).
  - Leads par sirf **Telecaller** ka filter hai, Owner ka nahi. Team page se kisi office wale ki leads kholo to uske naam ka chip aata hai, × se hatta hai.
  - Lead dene wali har list mein do heading: **Office** aur **Telecallers** (`byKind()`, `pages/crm/people.jsx`).
  - Naam mein kam se kam ek akshar zaroori hai, phone number naam nahi ban sakta.
- **Call ki list mein ek number ki ek hi line** (`DeviceDetail.jsx`): number ke saath kitni call hui. Upar ki line bhi number ginti hai,
  call ki ginti bracket mein. Line dabane par lead ka panel khulta hai, sabse upar call timeline (`LeadCalls.jsx`).
- **Phone ka page** (`DeviceDetail.jsx`): upar ek card (`PhoneCard`): kiska phone, status, details, aur neeche har kami ki ek line: kya galat hai,
  kaise theek hoga. Wajah server se "Kya galat hai. Kaise theek karein" likhkar aati hai (`deviceStatus`); list mein sirf pehla vaakya.
- **Team page** (`CRM/src/pages/Team.jsx`): do tab, **People** aur **Roles**, dono table. Har insaan ke saath uski khuli leads aur late
  follow-up; ginti dabane par wahi leads khulti hain (`/dashboard/crm/leads?view=open&owner=`). Hatana line ke laal icon se, hamesha poochkar.
  Role ki permission chhote badge mein: "Leads 7/10".
- **Lead ki details seedhe khaane hain** (`LeadFields.jsx`): panel mein Edit ya Save button nahi. Khaana chhodte hi (ya Enter par) save, list mein chunte hi save,
  Escape se purana wapas. Galti laal mein khaane ke neeche, aur likha hua wahin rehta hai. Jise sirf dekhne ki permission hai use wahi khaane band dikhte hain. Naya detail = `LeadFields.jsx` mein ek line.
- **Board ke column bhi kheenchkar aage-peeche hote hain** (upar ke arrow se pakdo; phone par dabaakar). Kram wahi hai jo table ke upar ke
  arrows ka hai (`useStageArrows`), ek jagah badlo to dono jagah. Header mein icon bada (`StageIcon big`, 40px): naam aur amount dono line jitna.
- **Board ke column par bhi teen dot** (`StageMenu`, table ke arrow wala hi menu): khiskao, hatao, wapas jodo. Board mein wahi stage hain jo table ke arrows mein (Lost bhi). Board par khud kuch hatao ya jodo, tabhi uski list alag hoti hai; Reset se phir table jaisi.
- **Lead ko Lost par chhodo to wajah poochhi jaati hai**, tabhi stage badalta hai.
- **Mouse ka wheel Board ko left-right khiskata hai.** Jis column mein card screen se zyada hon, uske card ke upar wheel usi ke card scroll karta hai.
- **Leads ka teesra roop Calendar hai** (`LeadCalendar`, `?layout=calendar`; niyam `calendar.js` mein), Table aur Board ke saath, har role ko: telecaller ko sirf apni leads. Mahina, aur daayein (chhoti screen par neeche) chuna hua din:
  Follow-up honey, Overdue laal, Meeting neela. Din mein 3 naam tak, zyada hon to "+5 more". Chhoti screen par naam ki jagah dot. Din ki list se call aur follow-up badalna. Time tabhi likho jab kisi ne chuna ho. Filter mein Follow-up ki jagah Show (Follow-ups, Meetings).
- **Board poori screen bharta hai:** leads kam hon tab bhi har column neeche tak. Zyada hon to column ke andar scroll, page nahi.
- **Telecaller ke 6 stage** (`callerStages()`, `pages/crm/pipelineStages.js`): New leads, Follow up, Meeting booked, Negotiation, Converted,
  Closed. Lead ka asli stage wahi rehta hai jo owner ko dikhta hai, sirf naam aur ginti alag. Lead ka stage list se milana ho to hamesha
  `stageOf()` se, aur rang `lists.stages` ke `color` se.
- **CRM ka login page** (`CRM/src/pages/LoginSlides.jsx`): baayein features ka slider. Naya feature = `SLIDES` mein ek line aur
  `CRM/public/login/` mein ek image (4:3, webp, background `#2B1B17`).
- **Plan & billing** (`CRM/src/pages/Plan.jsx`, sirf owner): ek hi page, tab nahi. **Subscription** (sirf abhi wala plan: kitne din bache gol ghere mein, daam, kitne log, kya-kya milta hai),
  uske neeche sirf zaroorat par `Notice` card (bill baaki, renew), phir **Payment information** aur **Billing history**. Saare plan
  page par nahi, "Upgrade plan" ke dialog mein: upar samay ka switch (Monthly, 3 months, 6 months, Annually), neeche teeno plan ke
  card saath-saath (`pickFor` wala ubhra hua; phone par side mein khiskte hain). Plan mein jo nahi hai wo cross ke saath halka, jo abhi bana nahi
  wo "Soon" ke saath. Plan, daam aur features server se aate hain (`Backend/services/crmPlans.js`), page par mat likho; card dabane
  par us plan ka bill. Kitne mein se kitne = har ek ka ek dash (`Used`, `parts.jsx`). Invoice `PlanInvoice.jsx` mein: kaagaz jaisa, PDF usi se
  banta hai (`utils/sheetPdf.js`: hamesha ek A4 page, text copy aur search hota hai). "Tax invoice", CGST/SGST/IGST aur Reverse charge tabhi
  aate hain jab BuzingBee ka GSTIN bhara ho.
- **WhatsApp page** (`CRM/src/pages/WhatsApp.jsx`): number juda na ho to sirf ek card aur ek button (`Connect`). Juda ho to chaar hisse, har ek ki menu mein (WhatsApp group) apni row: **Templates** (table mein WID, yaani Meta ka template id, search bhi usse; filter Category, Status, Language; bhasha category ke neeche),
  **Template library** (`TemplateLibrary`: ek jaisi unchai ke card, filter Category, Topic, Made by, Language, aakhir mein search; BuzingBee ke likhe `starters.js` mein English aur Hindi dono, "Use" par New template ka form bhara hua khulta hai; Meta ke apne "Use this template" mein, unke shabd nahi badalte),
  **Automation** (nayi lead ko apne aap jaane wala, ek form aur saath mein preview), **Messages** (chat), **Channels** (saare number ek table mein: upar "Connect a number", har line mein Check (Meta se poochta hai, wajah ek popup mein), aur icon se Edit (photo aur details, Facebook aur Instagram jodne ke button jo Meta ki screen kholte hain kyunki Meta iska API nahi deta, saath mein customer wala preview), Make main (star), card jodna aur Disconnect; Mobile number, Number ID aur Name alag-alag column, Account ID nahi dikhate; number, quality, limit sirf isi table mein; kisi tab par inke card nahi). Template banate aur bhejte waqt message waisa hi dikhta hai jaisa customer ke phone par (`Bubble`). **New template** (`TemplateDialog`) Meta jaise teen step mein hai (upar `Stepper`, neeche baayein Discard, daayein Back aur Next): **Set up template** (`TemplateSetup`: category ke teen tab icon ke saath Marketing, Utility, Authentication; neeche type ke radio card: Default, Catalog, Carousel, One-time passcode; jo abhi nahi bhej sakte, jaise Calling permission request, wo "Soon" aur wajah ke saath; Marketing aur Utility mein "Open template library"), **Edit template** (sirf us type ke hisse) aur **Submit for review** (sab ek nazar mein). Next par server form jaanchta hai (`/templates/check`), Meta ko kuch aakhri button par hi jaata hai. Har type, button aur samay `templateKinds.js` mein likha hai, Meta ki limit server par bhi (`services/whatsappTemplates.js`). Form ke hisse `Part` se (naam, chhota hint, daayein ginti "90 of 1,024" ya switch): WhatsApp number (pehle se main number chuna hua), naam, bhasha; upar kya ho (Nothing, Heading, Photo, Video, PDF); message (emoji, bold, italic, strike, typewriter, "Add a blank", har blank ka sample); chhoti line; button (10 tak, 3 se zyada list mein); Carousel ke 2 se 10 card (`Cards`, ek waqt mein ek khula, sab ek jaise bane); Validity period (Utility aur Authentication). Passcode sirf haath se bhejte hain, Campaigns aur Automation mein nahi (`cannotSendAlone`). Saath mein asli phone jaisa preview (`PhoneBubble`: WhatsApp ki chat, upar us number ka WhatsApp wala asli naam aur photo (Meta se); jo wahan na ho to onboarding wala; photo chunne se pehle demo tasveer `CRM/public/demo` se, "Example" likhkar; Meta par maujood asli photo ki jagah demo kabhi nahi), jo View (`TemplateView`) mein bhi hai: naam ke neeche status, category, bhasha ke chip, phir status ka matlab ek card mein, Details, Blanks aur Buttons ki line wali list, neeche Make a copy, Edit, Send. **Edit** wahi form hai (`editOf`), pehla step nahi; Meta sirf Approved, Rejected aur Paused badalne deta hai, naam aur bhasha kabhi nahi, Approved ki category bhi nahi; purani photo rah sakti hai. Jo na badle uska Edit band, wajah ke saath (`cannotEdit`). Template Meta ke account ka hota hai, number ka nahi: ek se zyada number ho to list mein naam ke neeche likho kis number ka hai; Campaigns aur Automation mein sirf main number ke template (`t.main`). Galti par form wahi pahunchta hai jahan galti hai. Copy purane template se naya form bharta hai, photo ya file dobara chunni padti hai. Meta ke shabd
  (APPROVED, UTILITY) seedhe mat dikhao, `whatsapp/words.js` se lo.
- **Chat** (`CRM/src/pages/whatsapp/Chats.jsx`): WhatsApp Web jaisa, poori jagah mein (`flush`): baayein log, daayein baatcheet; phone par ek waqt mein ek. Hara dot = customer ne aakhri baar likha, jawab baaki.
  24 ghante nikal jaayein to likhne ke box ki jagah wajah aur "Send a template".
- **Demo panel:** example data (campaign, chats) sirf us company mein dikhta hai jise AdminPanel > Clients > client ka page > teen dot > **Use as demo** kiya ho (`useDemo`). Asli client ko kabhi nahi; uske khaali page par seedhi khaali screen.
- **Demo ke leads, calls, telecaller, phone aur forms** (`Backend/services/demoData.js`): wahi teen dot > **Fill with example data**. Ye asli records hain par sirf demo company mein; dobara dabane par purane hatkar aaj tak ke naye bante hain, aur **Stop using as demo** par mit jaate hain.
- **Example campaign** (`DEMO`, `pages/campaigns/words.js`): pehli campaign banne tak dikhti hai, hamesha "Example" likhkar; database mein nahi jaati. Asli aur example ke number kabhi saath mein mat jodo.
- **Example chats** (`pages/whatsapp/demoChats.js`): Messages mein pehli asli chat aane tak; "Example" sirf khuli chat ke upar, list mein nahi. Saare example number hata do to sirf padh sakte hain.
- **Demo mein WhatsApp jodna** (`DemoConnect.jsx`, `demoWhatsapp.js`): steps sirf dikhaye jaate hain, kuch type nahi hota. Uske baad WhatsApp ke page browser mein hi jawab paate hain; server ya Meta ko kuch nahi jaata, refresh par naye badlav hat jaate hain. Do number pehle se jude milte hain; **Connect a number** se steps dikhte hain. Demo ka apna asli number ho to wahi dikhta hai.
- **Tour** (`components/Tour.jsx`): sirf demo mein, har sign-in par ek baar; neeche daayein ek card, page uske peeche badalte hain. Dobara: naam wale menu > **Show the tour**. Naye page ki line `SAYS` mein likho.
- **Campaigns page** (`CRM/src/pages/Campaigns.jsx`): upar tab ginti ke saath aur "New campaign", phir filter, search, table. Mila hua hissa hari patti se (`Rate`). Plan mein na ho ya number juda na ho
  to wajah aur button usi jagah jahan "New campaign" hota, poori chaudai wali patti nahi. Form mein hamesha dikhao kitne log payenge aur kaun kyu chhoota. Report ke paanch number Dashboard jaise cards mein (`components/stats.jsx`): icon, ginti, %, aur patli line.
- **Meta leads page** (`CRM/src/pages/LeadAds.jsx`): Page juda na ho to ek card aur ek button. Juda ho to Pages ki list: haalat, kitni leads, kaunsa product. Kuch ruka ho to wajah status ke neeche.
- Plan ki limit poori ho to button band mat karo: dabane par batao ki kyu, aur plan ka raasta do.
- Phone number har jagah `prettyPhone()` se: 98765 43210.
- Search ke andar ka likha chhota ho, taaki poora dikhe.
- Chart: `components/charts.jsx`. Pehle line, button dabane par bar, phir table.
- Chart mein do line tak, naam upar dot ke saath.
- Poore ke hisse (Analytics ka "Where they came from") gol chart mein: `RingPanel`. Beech mein jod, bagal mein naam, ginti aur %. Bade 5 ka apna rang, baaki grey mein ek saath.
- **Reports** (`CRM/src/pages/crm/Reports.jsx`): upar tab (Monthly, Daily, Telecallers, Sources) aur filter,
  phir chart, neeche table. Telecallers aur Sources ke chart gol (`RingPanel`), seedhi bar patti nahi. Chart ke naam ke neeche table ka jod. Mahina abhi chal raha ho to "So far" likho.
  Rupaye bina paise ke. File download sirf icon.

## 9. Shabd

- Aasaan shabd, chhote vaakya. Poore CAPITAL mein label nahi.
- Product ka naam **CRM** (poora: BuzingBee CRM). Koi aur naam nahi.
- "Clients" likho, "Companies" nahi. Jodna "Onboarding" hai.
- BuzingBee ka office aur CRM alag hain. CRM app mein BuzingBee ke office ke log, leads ya calls kabhi mat dikhao. BuzingBee khud CRM le to wo aam client jaisa dikhta hai, "own use" jaisa koi alag plan nahi. Ye rok server par hai (`fromCrmApp`, `Backend/middleware/authMiddleware.js`): CRM app se office ka login har request par 401 pata hai.
- Number kabhi andaaze se nahi. Data na ho to khaali jagah par likho ki kya karna hai.

## 10. Naya kuch banate waqt

1. Pehle dekho ki waisa component hai ya nahi: `components/common.jsx`, `CRM/src/components/parts.jsx`,
   `DataTable`, `charts.jsx`, `StagePill`, filter ke liye `pages/crm/filters.jsx`.
2. `charts.jsx`, `common.jsx` aur `AppDownload.jsx` dono apps mein lagbhag ek jaisi copy hain. **Ek badlo to doosri bhi.**
3. **Leads, Reports, Telecallers aur Phones sirf CRM mein hain** (`CRM/src/pages/crm/`). BuzingBee ke AdminPanel mein Sales ka kuch wapas mat lao: na menu, na dashboard, na permission.
4. Dono mein `npm run lint` chalao.
5. Computer (1440px) aur phone (375px) dono par dekho. Kuch bhi side mein scroll na ho.

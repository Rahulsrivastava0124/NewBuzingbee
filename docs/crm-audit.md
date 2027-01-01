# CRM ki poori jaanch

Tareekh: 30 December 2026
Status: **Sirf jaanch. Code mein kuch nahi badla.**

## Kya jaancha

- Client ka CRM aur BuzingBee AdminPanel ka CRM: saare pages, computer, tablet aur phone size par
- Telecaller app: code aur uske server ke kaam. **Asli phone par chala kar nahi dekha.**
- Judi hui cheezein: website enquiry, call record, salary, client onboarding, bill, permission

Test alag database par banaye hue data se hua. Live data ko haath nahi lagaya. Asli WhatsApp aur email bhi nahi bheje, isliye unka pahunchna jaancha nahi gaya.

Har kami ke saath likha hai ki wo **chala kar dekhi** ya sirf **code padh kar** mili.

## Jo sahi chal raha hai

- Client ko BuzingBee ki leads nahi dikhti.
- Bina permission ke lead delete, settings aur team tak pahunch band hai.
- Website enquiry turant lead banti hai. Wahi insaan dobara form bhare to nayi lead nahi banti.
- Call apne aap lead par chadhti hai. Telecaller usi call par note likhe to do baar nahi ginta.
- "Lost" karne par wajah zaroori hai. Band ho chuki lead ka follow-up hat jaata hai.
- Server ke 23 ke 23 test pass hain.

---

## A. Sabse pehle theek karne layak

Inse paisa, lead ya kaam ka nuksaan hota hai.

### 1. Telecaller app se zaroori kaam nahi kar sakta
Telecaller sirf app chala sakta hai, web uske liye band hai. Lekin app mein follow-up ki tareekh lagana, stage badalna, "Interested" ya "Not interested" likhna aur deal ki keemat daalna hai hi nahi. App khud likhta hai "Set a follow-up date on a lead", par uska button nahi hai.
**Theek:** app ke lead page par follow-up, stage aur Settings wale call outcomes jodna. Server follow-up aur stage pehle se leta hai.
**Mila:** code padh kar. `BuzingBeeApp/src/screens/LeadDetailScreen.tsx`

### 2. Incentive galat rakam par banta hai
Incentive lead ke "Budget" par banta hai, "Proposal value" par nahi. Test mein proposal ₹50,000 aur budget ₹2,00,000 tha: 10% par incentive ₹20,000 bana, jabki ₹5,000 hona chahiye tha. Sirf proposal bhara ho to incentive ₹0 aata hai. Website ki lead mein budget wahi hota hai jo visitor ne form mein chuna.
**Theek:** Won karte samay asli deal ki rakam poochna, aur incentive, board aur Analytics teeno mein wahi rakam lena.
**Mila:** chala kar. `Backend/services/payslips.js:95`

### 3. Edit karne se follow-up ka samay badal jaata hai
Follow-up shaam 7:16 ka tha. Lead mein Edit khol kar bina kuch badle Save kiya, to wo dopahar 12:00 ka ho gaya.
**Theek:** form mein tareekh ke saath samay bhi rakhna.
**Mila:** chala kar. `CRM/src/pages/crm/LeadForm.jsx:140`

### 4. Import mein Indian tareekh ulti padhi jaati hai
CSV mein 05/01/2027 (5 January) likha tha, follow-up 1 May 2027 par chala gaya. Jo source list mein nahi hai (jaise JustDial) wo "Other" ban jaata hai aur asli naam kho jaata hai. Sirf insaan ka naam ho aur business ka na ho, to row fail hoti hai.
**Theek:** din pehle padhna, anjaan source ko note mein rakhna, business na ho to insaan ka naam lena.
**Mila:** chala kar. `Backend/controllers/leadController.js:414` aur `:376`

### 5. Telecaller ke jaane par kaam atak jaata hai
"Remove as telecaller" ke baad:
- uski leads usi ke naam par rehti hain, doosre ko nahi jaati
- aakhri mahine ki salary "Pay" nahi hoti
- purani slip aur documents nahi khulte
- usi naam se dobara jodna bhi mana ho jaata hai

**Theek:** hatate samay poochna ki leads kisko deni hain, aakhri hisaab karna, aur record "Left" naam se rakhna.
**Mila:** chala kar. `Backend/controllers/telecallerController.js:436`

### 6. BuzingBee ka hataya hua telecaller web par aa sakta hai
BuzingBee ke telecaller ko hatane ke baad uske number par web login ka code chala gaya. Pehle yahi mana tha. BuzingBee mein "Team" role wala saari leads dekhta hai (test mein 520 mein se 520).
**Theek:** telecaller hatate hi uska login band karna, jab tak aap alag se na kholein.
**Mila:** chala kar. `Backend/models/Admin.js:152`

### 7. Customer ki missed call par koi dhyan nahi jaata
Customer ne khud call ki aur kisi ne nahi uthayi. Lead ka follow-up phir bhi 5 din baad ka hi raha. Web par missed call ya anjaan number ki koi list nahi hai.
**Theek:** missed call aate hi lead "To call today" mein sabse upar aaye. Ek "Calls" page bane jahan anjaan number ko lead bana sakein.
**Mila:** chala kar. `Backend/controllers/mobileController.js`

### 8. Ek hi number ki kai leads ban jaati hain
Haath se lead jodne par, aur app se bhi, wahi number dobara le liya jaata hai. "abc12" jaisa phone aur galat email bhi save ho jaata hai. Import aur website mein ye rok pehle se hai.
**Theek:** save se pehle batana "Ye number pehle se hai: BB165", aur phone aur email ki jaanch.
**Mila:** chala kar. `Backend/controllers/leadController.js:145`, `mobileController.js:829` aur `:854`

### 9. Lead ka poora page client ke CRM mein chhupa hua hai
List aur board dono sirf side panel kholte hain. Poore page ka link kahin nahi hai. "How did it go?" (call ka nateeja), Handover aur "Assign call now" usi page par hain, isliye log unhe dhoondh nahi payenge.
**Theek:** ye teen cheezein side panel mein laana, ya panel mein "Open full page" dena.
**Mila:** chala kar. `CRM/src/pages/crm/LeadPanel.jsx`

### 10. Client ke CRM mein koi notification nahi (1 January 2027 ko theek hua: header mein ghanti)
Nayi lead, leave request ya phone band hone ka web par pata nahi chalta. Leave request telecaller ki list mein bhi nahi dikhti, sirf uske page ke andar.
**Theek:** upar ek ghanti: nayi lead, leave request, late follow-up, phone offline.
**Mila:** chala kar.

---

## B. Uske baad

### Lead aur call

| Kami | Kaise mila |
|---|---|
| **"Wrong number"** likhne par bhi lead "Contacted" ho jaati hai aur kal phir call aati hai | chala kar |
| Side panel mein lost lead par na "Lost" likha hai, na wajah. Upar "Never called" dikhta hai | chala kar |
| Stage ya owner badla to history mein kuch nahi likha jaata. Kisne badla, pata nahi chalta | chala kar |
| Galti se likhi call hatane par bhi call ki ginti, stage aur follow-up wapas nahi hote | chala kar |
| Bina owner ki lead ko telecaller call kare to wo call lead par nahi chadhti | chala kar |
| Lead delete ho gayi, par uska call task telecaller ke phone par khula rehta hai | chala kar |
| Follow-up "In 1 hour" lagaya to us samay koi yaad nahi dilata. Sirf subah ek summary jaati hai | code |
| Website enquiry ka email aur WhatsApp tabhi jaata hai jab number verify ho. Bina verify ki lead chupchaap aati hai | code |
| Follow-up "aaj" ka hisaab server ki ghadi se hai. Server UTC par ho to 5:30 ghante ka farq aayega | code |

### Salary aur leave

| Kami | Kaise mila |
|---|---|
| 28 December ko juda telecaller, phir bhi poore mahine ki salary (₹15,000) banti hai | chala kar |
| Sirf pichhle mahine ki salary baaki dikhti hai. Usse purana mahina baaki ho to dikhta hi nahi | chala kar |
| "1 leave request waiting" likha hai, par kis mahine ki hai ye nahi | chala kar |

### Judi hui cheezein

| Kami | Kaise mila |
|---|---|
| Won lead Finance mein client nahi banti. Naam, phone, rakam sab dobara likhna padta hai | code |
| Client ko apne Plan page par bill, raseed aur baaki rakam nahi dikhti | code |
| Client ki lead apne aap aane ka koi raasta nahi (website form, Google, Meta). Ye aage ke plan mein hai | code |
| Saari leads ek saath load hoti hain: 520 leads par 500 KB. Hazaaron leads par page dheema hoga | chala kar |

---

## C. Design aur chhoti baatein

### Design

| Kami | Kahan |
|---|---|
| Call outcomes ka doosra hissa screen se 260px bahar chala jaata hai | Settings, 1024px screen |
| Outcome ke naam kat jaate hain ("Intereste", "Call back") | Settings, phone |
| Net pay ki rakam "Pay" button ke neeche kat jaati hai | Telecallers, tablet |
| Page daayein-baayein khisakta hai (45px) | Telecaller ka page, phone |
| Search aur filter phone ki aadhi screen le lete hain, leads neeche se shuru hoti hain | Leads, phone |
| Phone ki list mein number nahi dikhta, aur Call aur WhatsApp button chhote hain (30px) | Leads, phone |
| "Assign", "Not contacted yet", "Not added" bahut halke rang mein hain, padhne mein dikkat | kai jagah |
| Board par aaj ka follow-up bhi laal dikhta hai, jaise late ho | Board |
| Board par har column mein ₹0, kyunki rakam bahut kam leads mein bhari hoti hai | Board |

### Chhoti baatein

| Kami | Kaise mila |
|---|---|
| Search mein kuch na mile to likha aata hai "No calls due today" | chala kar |
| Aadhi likhi lead ya note Cancel ya Next dabate hi bina pooche mit jaati hai | chala kar |
| Search aur filter page badalne ya reload par ud jaate hain. "Clear filters" button nahi | chala kar |
| Galat link par telecaller page hamesha "Loading telecaller..." par atka rehta hai | chala kar |
| Board par Won mein daalne par na poochta hai, na rakam maangta hai | code |
| Settings mein tab badalne par bina save ke badlaav chale jaate hain | code |
| App se bani lead ka source "field" ya "call" hota hai, jo filter ki list mein nahi | code |
| Leads load na hon to "Add your first lead" dikhta hai, jaise list khaali ho | code |
| AdminPanel ke lead page par "Handover to Ritik" pakka likha hua hai | chala kar |
| "Current marketing", "Main problem" jaise khaane agency ke hain. Har client ke kaam ke nahi, aur chhupa nahi sakte | code |
| Ek hi app ke teen naam: "field app", "mobile app", "BuzingBee app" | code |
| CSV export mein `=` se shuru hone wala naam Excel mein formula ban sakta hai | code |

---

## Kis kram mein karein

1. **Paisa aur samay:** 2, 3, 4, aur salary wali do kamiyan
2. **Security:** 6, saath mein 5
3. **Lead na chhoote:** 7, 8, 9, "Wrong number", lost lead ka panel
4. **Telecaller app:** 1. Iske liye app ka naya version banana aur sabke phone mein update karna padega
5. **Notification:** 10, follow-up ke samay yaad dilana
6. **Design aur chhoti baatein:** hissa C

Kadam 1, 2 aur 3 mein app update nahi chahiye, sirf web aur server badlenge.

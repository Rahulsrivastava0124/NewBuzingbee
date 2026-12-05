# BuzingBee Field App — Product Spec (PRD)

**Status:** Draft v1 · **Owner:** Rahul · **Platform:** React Native (Android-first)
**Backend:** existing BuzingBee admin API (`api.buzingbee.com`, Express + Mongoose).

> This app is an in-house call-tracking companion for the BuzingBee sales team. It is
> **inspired by** the Leadzam app's design, built entirely on BuzingBee's own code,
> backend and data. No Leadzam code, API, or assets are used.

---

## 1. Problem & goal

Sales/telecalling team members call leads from their phones. Today the AdminPanel CRM only
has what someone types in. We lose: who actually called whom, when, call duration, and the
recording. **Goal:** every outbound/inbound call a team member makes is automatically matched
to a CRM lead and synced to the backend — with the recording when the device made one — so
managers see real activity without manual entry.

## 2. Users & roles (reuse existing)

Mirror the backend roles exactly (`Admin.role`): **super**, **admin**, **team**, plus CRM
access flag (`showCrm`). The app is primarily for **team** members (the callers) and **admin**
(oversight on the move).

| Role | In the app |
|------|-----------|
| team | Own leads, own call history, dial, log outcomes. Sees only own data (same scope rule as `leadController.scope`). |
| admin / super | All leads, team call activity, assign leads. |

## 3. Core features (MVP scope)

### 3.1 Auth
- Sign in with existing admin credentials (email + password) → JWT, same as AdminPanel.
- Role/CRM gate identical to web (`requireCrm`). No separate account system.
- Device registration: on login, register this device (id, model, OS, app version).

### 3.2 Lead list & detail
- Pull the caller's leads (`GET /leads`, scoped). Cursor-paged.
- Lead detail: contact info, stage, temperature, activity timeline — read-only mirror of web,
  plus the two write actions below.
- **Dial** button → opens the phone dialer with the lead's number (`tel:` intent).

### 3.3 SIM calling + recording (the differentiator)
Agents call from the **device SIM** (normal cellular call). Phones are **company-issued and
MDM-managed**, which is what makes recording possible. The app's native core captures the
**call log** and the **recording**, matches each call to a lead by number (last-10), and
uploads the audio (presigned, direct to R2).
- **Outbound:** agent taps **Call** on a lead → native SIM call → captured + recorded.
- **Inbound:** incoming SIM call → captured; matched to a lead or shown as Unknown.
- **Unknown number** (not a lead) → recent-calls list shows **Convert to lead** (§3.3b).

> **Why this needs managed phones:** Android (10+) forbids ordinary apps from recording a
> cellular call. Two supported routes on company hardware (architecture §1):
> **B1 (recommended)** — one standard phone model whose system recorder records both sides;
> MDM (device-owner) enables it + grants perms + keeps the service alive; the app harvests the
> recording file from the known path. **B2** — ship the app as a privileged system app
> (`CAPTURE_AUDIO_OUTPUT`) to record in-app directly; needs device-image control.
> MDM alone does **not** unlock call-audio capture — it solves persistence/permissions/battery.
> Only calls on this app's flow are recorded; personal calls can be excluded by policy/number list.

### 3.3b Convert unknown number to lead
The recent-calls / number list shows every call through the app. A call whose number is not in
the CRM appears as **"Unknown"** with a **Convert to lead** button → creates a lead
(`BB###`, owned by the caller) and back-links that call + its recording. Works for inbound and
outbound. Same action available to managers on the web AdminPanel.

### 3.4 Log outcome
- After a call, prompt (or let the user open the call) to set: outcome (connected / no-answer /
  busy / wrong-number), note, next follow-up date, stage change. Writes to the lead's
  `activities` + fields (same shape as `addActivity` / `updateLead`).

### 3.5 Click-to-call from backend (phase 2)
- Manager assigns a call task → FCM push → app shows "call X now" → dials → acks completion.
  (Mirrors Leadzam `DialRequestDto` / `AckDialRequest`.)

### 3.6 Notifications
- FCM push: new lead assigned, follow-up due, call task.

## 4. Non-goals (explicitly out of MVP)

- **iOS.** iOS gives no call-log or call-recording access, even on managed devices. SIM-call
  recording is Android-only. A reduced iOS build (view leads + log notes) is a separate later call.
- **Unmanaged / personal phones.** Recording relies on company-issued, MDM-managed phones
  (§3.3). The app can run on a personal phone for leads + outcomes, but won't reliably record.
- Cloud-telephony / per-minute calling (rejected — using the SIM).
- WhatsApp integration (Leadzam has it; defer — backend doesn't expose it yet).
- AI call transcription/analysis (phase 3+).
- Offline-first full CRM editing (MVP: read + queue writes; not a full local mirror).
- In-app lead editing beyond outcome/stage/follow-up/notes.

## 5. Key user flows

**A. Daily calling**
1. Open app → lead list (follow-ups due first).
2. Tap lead → Dial → phone call happens.
3. Return to app → outcome prompt → set result + next follow-up.
4. Background: call + recording sync to backend; manager sees it on web AdminPanel.

**B. Unknown-number call**
1. Caller receives a call from a number not in CRM.
2. App shows it under "Unmatched calls" → "Create lead" prefilled with the number.

**C. First run / setup**
1. Phone is MDM-enrolled (device-owner) before handing to the agent — app pre-installed,
   permissions + battery-optimization + recorder setting applied by policy.
2. Agent signs in. Minimal or no permission wizard (MDM handled it); app verifies perms +
   recorder are active and shows a "sync status" indicator.
3. One-time recording-consent acknowledgement (legal).

## 6. Success metrics
- % of team calls auto-captured vs. manual entries (target: >90% of dialed leads logged
  without typing).
- Recording attach rate on devices with a recorder enabled.
- Median lag between call end and appearing on web AdminPanel (< 2 min on network).

## 7. Privacy & consent (must-have, not optional)
- **Call recording consent is a legal requirement.** The team must have consent to record,
  and leads must be informed per local law (India: both-party awareness advisable). Add a
  consent acknowledgement at setup and a backend flag per device/user.
- Recordings contain personal data → encrypt at rest (R2) + access only via signed URLs +
  retention policy. Document in your privacy policy (you already maintain `privacy-policy`,
  `grievance-policy` pages — add a mobile-app + recording clause).
- Minimize: upload only calls matched to a CRM lead; don't harvest personal calls. Give the
  user an "exclude this number" list.

## 8. Open questions
- **B1 vs B2** (architecture §1): harvest the system recorder's file (recommended), or go
  privileged system app for direct capture? B1 unless you control the device image.
- **Which phone model + which MDM/EMM?** (Scalefusion / Esper / Hexnode / Google-native.)
  The model's recorder behaviour + file path drives `RecordingFinder`. Pick + test one model.
- Confirm the standard model can record **both sides** of a call (test before committing).
- Retention period for recordings in R2?
- Multi-SIM handling needed (field teams)? Likely yes.

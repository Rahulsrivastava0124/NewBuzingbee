# BuzingBee Field App — Build / Dev Plan

Phased, so value lands early and the risky native work is de-risked before you over-invest.

---

## Phase 0 — Decide & set up  *(before any app code)*

- [ ] **Recording route:** B1 (harvest system recorder file — recommended) vs B2 (privileged
      system app). (Arch §1.) Default B1.
- [ ] **Pick + test ONE phone model** — confirm its dialer/recorder records **both sides** and
      find where it writes the file. This gates the whole project; do it first.
- [ ] **Pick an MDM/EMM** (Scalefusion / Esper / Hexnode / Google-native) and do a device-owner
      enrollment of one test phone: auto-install app, grant perms, disable battery-opt, lock recorder on.
- [ ] Legal: recording-consent clause in privacy + grievance policy. Confirm India consent stance.
- [ ] Decide JWT: keep long-lived + silent re-login, or add `/mobile/session/refresh`.
- [ ] RN project: `npx @react-native-community/cli init BuzingBeeApp --template react-native-template-typescript`.
      New top-level folder `BuzingBeeApp/` (sibling of `AdminPanel`, `Backend`).
- [ ] Firebase project + FCM (`google-services.json`); Sentry RN project.

**Exit:** a test phone is MDM-enrolled, its recorder verified to capture both sides to a known
path, empty RN app builds on it.

---

## Phase 1 — Auth + Leads + Dial (pure RN, no native core)  ← ship this first

Delivers a usable app with zero Kotlin. ~1–2 weeks.

- [ ] API client: port `AdminPanel/src/services/api.js` logic (base-url resolve, token expiry,
      401 handling) to RN + Keychain storage.
- [ ] Login screen → existing `/api/admin/login`; gate on CRM access.
- [ ] Backend: add `utils/respond.js`, `utils/paginate.js`, cursor `GET /api/mobile/leads`
      (+ `requireCrm`). Add `*.check.js` to `npm test`.
- [ ] Lead list (TanStack Query, infinite scroll on `nextCursor`, follow-ups-due first).
- [ ] Lead detail (read) + Dial button (`Linking.openURL('tel:...')`).
- [ ] Outcome form → `POST /api/mobile/leads/:id/outcome`.
- [ ] Device register + consent screens; permission wizard shell.

**Exit:** a team member can log in, see their leads, dial, and log an outcome that appears on
the web AdminPanel. **This alone justifies the project** even if Phase 2 slips.

---

## Phase 2 — Native capture core + sync  ← the differentiator

The real work: native Android + device testing. ~3–4 weeks.

- [ ] Backend: `Device`, `CallRecord`, `Recording` models + indexes; `POST /mobile/call-logs`
      (idempotent, ledger response); recording presign/confirm + signed-GET (storageService sketch #1).
- [ ] `GET /api/mobile/calls` (recent list) + `POST /api/mobile/leads/from-call` (convert).
- [ ] Native `BBCapture` module + `CaptureService` (foreground, data-sync).
- [ ] `CallLogReader` — high-water mark + 7-day backfill → `/mobile/call-logs`.
- [ ] **Recording:** B1 `RecordingFinder` (MediaStore + FileObserver on the model's path) →
      match by number+time → presigned upload. (Or B2 `CallRecorder(VOICE_CALL)` if privileged.)
- [ ] Local ledger (Room): discovered→queued→uploading→confirmed / quarantined+strikes.
- [ ] `BootReceiver` + watchdog; rely on MDM for battery-opt + auto-start.
- [ ] Server lead matching (last-10) + `call` activity; recent-calls UI with lead badge or
      **Convert to lead**; recording playback via signed url.

**Exit:** on the MDM-enrolled standard phone, a real SIM call auto-appears on web AdminPanel
with its recording attached, within ~1–2 min, and survives a reboot. An unknown-number call
shows a working **Convert to lead** button.

**De-risk early:** before the full phase, a 1–2 day spike on the real model — read one call-log
row, locate + upload one recording file to R2. The recorder path/behaviour is the main risk;
prove it on the exact model you'll deploy.

---

## Phase 3 — Push & polish

- [x] FCM push: call task, new lead assigned (create/reassign/bulk), and a 9:30 IST
      "follow-ups due today" summary. Backend `services/pushService.js` (FCM HTTP v1, no SDK)
      + `services/followUpDigest.js`; app `src/push.ts` (expo-notifications). **Off until
      Firebase is set up**: `google-services.json` in `BuzingBeeApp/` + `FIREBASE_*` in Backend `.env`.
- [x] Call tasks + manager assignment UI on web. `CallTask` model, `/mobile/tasks` (+ `/ack`)
      and manager `/mobile/admin/tasks`; web lead page **Call tasks** card; app Today
      **Calls to make** (polls every minute until push). Logging the outcome closes the task.
- [ ] Multi-SIM handling (`simId`).
- [x] Health heartbeat → "device status" view for managers (which phones stopped recording).
      Native heartbeat after every sync (`Health.kt`) → `POST /mobile/devices/heartbeat`;
      web admin **Field phones** page (`/dashboard/crm/devices`) with status + Revoke/Restore.
- [ ] App updates via MDM push (no self-update APK needed — the fleet is managed).

---

## Phase 4 — Release

- [ ] Distribution via **MDM** (push the app + updates to the managed fleet). Play Console
      internal track optional for QA builds.
- [ ] Recording retention job on backend (cron) + signed-GET playback in web AdminPanel.
- [x] Device revocation UI (super/admin) → `Device.revokedAt` (on the Field phones page;
      a revoked phone stops capture at its next heartbeat).
- [ ] Monitoring: Sentry alerts, sync-lag dashboard.

---

## Tech choices (summary)
| Layer | Pick |
|------|------|
| App | Expo (SDK 58, dev build + EAS) + React Native + TypeScript |
| Calling | device SIM (native cellular call) |
| Capture core | Kotlin (TurboModule + foreground Service + WorkManager + Room) |
| Recording | B1 system-recorder file harvest (or B2 privileged `VOICE_CALL`) → presigned to R2 |
| Fleet | company phones, MDM device-owner (Scalefusion/Esper/Hexnode/…) |
| Nav / data | React Navigation + TanStack Query |
| Token / push / errors | expo-secure-store · FCM (expo-notifications) · Sentry RN |
| Backend | existing Express/Mongoose — new `/api/mobile/*` + R2 presign |

## Effort reality
- Phase 1: small, standard RN.
- Phase 2: native Android capture + per-model recorder behaviour is the real cost. Spike the
  exact phone model first.
- MDM/fleet is an ops workstream in parallel (device procurement, enrollment, policies).
- iOS: out (no call access, even managed).
- No per-minute call cost (using the SIM) — cost is phones + MDM licensing + R2 storage.

## Where these docs live
`docs/mobile-app/` — this folder. The app itself goes in a new `BuzingBeeApp/` folder; backend
changes go in the existing `Backend/`.

# BuzingBee Field App — Technical Architecture

**Platform:** React Native UI + **native Kotlin capture core** · **Calls:** device SIM (cellular)
· **Devices:** company-issued, MDM-managed · **Backend:** existing Express/Mongoose + R2.

---

## 1. The calling + recording model (read this first)

**Decided:** agents call from the **device SIM** (normal cellular call) and the app records the
call. Because Android forbids ordinary apps from recording the `VOICE_CALL` stream, this only
works on **company-controlled devices**, one of two ways:

### B1 — Managed device + device-recorder harvest  *(recommended, practical)*
- Standardise on **one phone model** whose dialer/recorder can record both sides of a call.
- Enroll every phone via **MDM as device owner** (Android Enterprise, fully managed). Device
  owner lets you: silently grant runtime permissions, disable battery optimization, force
  auto-start, lock the recorder setting on, and remote-manage/revoke.
- The **phone's own recorder** writes the call audio (it has system privilege). Our native
  core **reads that file** from the known path (fixed because you control the model), matches
  it to the call log by number+time, and uploads it (presigned, to R2).
- Reliable **because you control the hardware + OS settings** — the per-OEM guesswork that
  plagues consumer-phone harvesting goes away.

### B2 — Privileged system app + direct capture  *(only if you control the device image)*
- Ship the app in `/system/priv-app` with a **privapp-permissions allowlist** granting
  `android.permission.CAPTURE_AUDIO_OUTPUT` (a `signature|privileged` permission), or sign it
  with the platform key. Then `MediaRecorder(AudioSource.VOICE_CALL)` records both sides
  directly in-app — no recorder app, no file harvesting.
- Needs an OEM/ROM partnership or your own provisioning of the system image. Heavy, but the
  cleanest recording if you own the device pipeline.

> Reality check: **MDM / device-owner alone does NOT grant call-audio capture.** A managed app
> is still a normal app for audio purposes. Device owner solves *persistence, permissions,
> battery, lock-down* — not the `VOICE_CALL` barrier. That barrier is cleared only by B2
> (privileged) or sidestepped by B1 (let the system recorder do it, harvest the file).
>
> **Recommendation: build B1.** It records both sides today on a fixed model, needs no ROM
> work, and the MDM you deploy for B1 is reusable if you later move to B2.

No cloud-telephony provider, no per-minute call cost. The tradeoff is the native Android core
+ device fleet management.

## 2. High-level diagram

```
┌─────── Company phone (MDM device-owner) ──────────────────────────────────────┐
│  React Native (UI)                     │  Native Kotlin capture core           │
│  • Auth / token (Keychain)             │  • CaptureService (foreground)        │
│  • Lead list (cursor paged)            │  • CallLogReader (ContentProvider)    │
│  • Lead detail + outcome               │  • RecordingFinder  [B1]              │
│  • Recent calls + "Convert to lead"    │     or CallRecorder(VOICE_CALL) [B2]  │
│  • Permission/setup (mostly auto via   │  • SyncManager (WorkManager, ledger)  │
│    MDM)                                 │  • BootReceiver / Watchdog           │
└──────────────┬───────────────────────────────────┬────────────────────────────┘
               │ JS↔native bridge                   │
               ▼  HTTPS (JWT + X-BB-Device-Id)                                     
   ┌──────────── BuzingBee Backend (Express/Mongoose) ───────────────────────────┐
   │  /api/mobile/* : leads, call-logs (idempotent), recordings (presign/confirm),│
   │                  outcome, from-call (convert), recent calls                  │
   └──────┬───────────────────────────────┬───────────────────────────┬──────────┘
          │ presigned PUT (audio)          │                           │
          ▼                                ▼                           ▼
     Cloudflare R2                    MongoDB (leads, devices,     signed-GET playback
     (your recordings)                 callrecords, recordings)     on web AdminPanel
```

## 3. App stack (RN)

| Concern | Choice | Note |
|--------|--------|------|
| Language | TypeScript | |
| Navigation / data | React Navigation + TanStack Query | cursor pagination |
| HTTP / token | fetch wrapper (port `AdminPanel/src/services/api.js`) + react-native-keychain | |
| Push | @react-native-firebase/messaging + notifee | assigned-lead / follow-up |
| Phone numbers | libphonenumber-js | normalize to last-10 (match backend) |
| Errors | Sentry RN | |

## 4. Native capture core (Kotlin)

RN native module `BBCapture` + a foreground **Service**. MDM device-owner silently grants its
permissions and keeps it alive.

- **CaptureService** (`FOREGROUND_SERVICE_DATA_SYNC`): long-lived, persistent notification.
  Started on login + boot; device-owner exempts it from battery optimization.
- **CallLogReader**: queries `CallLog.Calls` past a stored high-water mark →
  `{sourceCallId, number, type(in/out), durationSec, timestamp, simId}`.
- **Recording source:**
  - **B1 `RecordingFinder`** — `MediaStore.Audio` query + `FileObserver` on the fixed model's
    recorder output dir; match new audio file to a call by number+time window.
  - **B2 `CallRecorder`** — on `PHONE_STATE` OFFHOOK, `MediaRecorder(VOICE_CALL)` → file; stop
    on IDLE. (Requires the privileged permission from §1 B2.)
- **SyncManager** (`WorkManager`, network-constrained, backoff):
  1. push new call-log rows → `POST /api/mobile/call-logs` (idempotent)
  2. per recording: presign → PUT to R2 → confirm → `POST /api/mobile/recordings/confirm`
- **BootReceiver / Watchdog**: restart after reboot / `MY_PACKAGE_REPLACED`.

Bridge: `BBCapture.start(token, deviceId)`, `.stop()`, `.getLedgerStatus()`; events
`onCallCaptured`, `onRecordingUploaded`, `onSyncError`.

## 5. Data model (MongoDB — new)

Reuse `Lead`, `Admin`, `Counter`. Add:

**`Device`** — one per managed phone.
```
{ _id, admin, deviceId(unique per admin), model, osVersion, appVersion, fcmToken,
  lastSeenAt, revokedAt, consentRecordingAt, mdmEnrolled:Boolean, createdAt }
```
**`CallRecord`** — one per captured SIM call.
```
{ _id, admin, device, lead: ObjectId|null, direction:"outbound"|"inbound",
  phone, phoneLast10, startedAt, durationSec, simId, outcome,
  recording: ObjectId|null, sourceCallId:String, createdAt }
// unique: { device, sourceCallId }   // idempotent re-sync
```
**`Recording`** — one per uploaded file.
```
{ _id, admin, call: ObjectId(CallRecord)(unique), r2Key, bytes, mimeType,
  durationSec, capturedAt, createdAt }
```
**Matching:** `phoneLast10` vs `Lead.phone` last-10 (same `last10()` as `importLeads`). Matched
→ append a `call` activity to the lead. Unmatched → `lead:null` → **Convert to lead** (§6).

## 6. "Convert to lead" for unknown numbers
Recent-calls list (`GET /api/mobile/calls`) returns each `CallRecord` with its matched lead or
`lead:null`. `lead:null` rows show **Convert to lead** → `POST /api/mobile/leads/from-call
{ phone, callRecordId }` → creates `Lead` (`BB###`, owner = caller), back-links the call +
recording. Inbound and outbound. Same on web AdminPanel.

## 7. Reliability: completeness ledger
Native local DB (Room/SQLite) row per call/recording: `discovered → queued → uploading →
confirmed` or `quarantined`(+strikes). Server dedupes on `{device, sourceCallId}` so re-sends
are safe. First run backfills ~7 days, then high-water mark only. Surface counts in a
"sync status" screen so ops can spot a phone that stopped recording.

## 8. Auth & security
- Same JWT as AdminPanel; Keychain; headers `Authorization: Bearer`, `X-BB-Device-Id`,
  `X-BB-Client`. Optional `/mobile/session/refresh` for long-running devices.
- Recordings: presigned PUT to R2 (server never proxies audio); signed-GET for web playback;
  retention job. Consent flag per device required before any upload (law + policy).
- Device revocation (`revokedAt`) → backend rejects → app signs out + MDM can unenroll.
- No numbers/PII in URLs or logs (matches backend rules).

## 9. iOS
Out. iOS gives no call-log or call-recording access at all, even on managed devices. SIM-call
recording is Android-only. iOS would be a separate reduced build (view leads + log notes).

## 10. MDM / fleet (ops, not app code)
- Android Enterprise, device-owner enrollment (QR / zero-touch). Any EMM (Scalefusion, Hexnode,
  Esper, Google-native) works; Esper/Scalefusion are common in India.
- Policies: auto-install app, grant its runtime permissions, disable battery optimization,
  lock the recorder on, kiosk if desired, push app updates (replaces Leadzam's self-update APK).

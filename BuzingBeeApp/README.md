# BuzingBee Field App (React Native)

In-house Android call-tracking companion for the BuzingBee sales team. Talks to the existing
backend at `/api/mobile/*`. See [`../docs/mobile-app/`](../docs/mobile-app/README.md) for the
full spec, architecture, API contract and build plan.

## Status
**Source skeleton — not yet a buildable RN project.** The files in `src/` are the app logic
(API client matching the backend, types, screens). You still need to generate the native RN
project shell around them (below) — that step needs the Android SDK + RN CLI, which aren't in
this environment.

## Make it buildable
```bash
# from the repo root, in a machine with Node + JDK 17 + Android SDK
npx @react-native-community/cli@latest init BuzingBeeApp --directory BuzingBeeApp --pm npm
# that creates android/, ios/, metro + babel config, App.tsx, package.json
# then merge: keep the generated native dirs; copy this src/ over the generated src (or root),
# and add the deps below.
```

## Dependencies to add
```bash
npm i @react-navigation/native @react-navigation/native-stack \
      react-native-screens react-native-safe-area-context \
      @tanstack/react-query react-native-keychain \
      @react-native-firebase/app @react-native-firebase/messaging @notifee/react-native \
      libphonenumber-js @sentry/react-native
```
Native capture core (Phase 2, Kotlin) is a separate module — see architecture §4; not in this skeleton.

## Configure
Set the API base URL for your build. Dev points at the LAN IP of the backend (`http://<ip>:3001/api`),
prod at `https://api.buzingbee.com/api`. See `src/api/client.ts` (`API_BASE_URL`).

## What's here (Phase 1)
- `src/api/client.ts` — fetch wrapper: base URL, JWT header, `X-BB-Device-Id` / `X-BB-Client`.
- `src/api/mobile.ts` — typed calls to every `/api/mobile/*` endpoint.
- `src/api/auth.ts` — login + token storage (Keychain).
- `src/device.ts` — persistent device id (Keychain), register on login/startup, consent.
- `src/types.ts` — shared types mirroring the backend.
- `src/App.tsx` — navigation + react-query provider; routes to Consent until it's accepted.
- `src/screens/` — Login, Consent, LeadList (search + Sign out + New lead), NewLead,
  LeadDetail (+ call history), RecentCalls (with **Convert to lead**), SyncStatus.

### Flow
Login → register device (`/mobile/devices/register`) → if no recording consent, Consent
screen (`/mobile/devices/consent`) → Leads. Leads list shows follow-ups due, with a search box
(name / phone / lead ID) and **+ New lead**. Lead detail logs outcomes and shows that lead's
captured calls. Recent Calls lists all captured calls; unknown numbers get **Convert to lead**.

## Phase 2 — native capture core (Android/Kotlin)
`android/app/src/main/java/com/buzingbee/capture/` — dependency-free (HttpURLConnection +
org.json), drives SIM call capture + recording upload:
- `CaptureService` — foreground service, syncs every 15 min; `BootReceiver` restarts it.
- `CallLogReader` — reads `CallLog.Calls` past a high-water mark.
- `RecordingFinder` — matches the device recorder's audio file to a call via `MediaStore`.
- `SyncManager` — POST `/mobile/call-logs`, then presign → PUT to R2 → confirm per recording.
- `CapturePrefs` — config + high-water + uploaded/quarantine ledger.
- `BBCaptureModule` / `BBCapturePackage` — RN bridge (`start/stop/syncNow/getLedgerStatus`).

JS side: `src/capture/BBCapture.ts` (safe no-op if the module isn't present),
`src/screens/SyncStatusScreen.tsx`, and `src/device.ts` starts capture after consent / login
and stops it on logout.

### Wiring the native core (after `react-native init`)
1. Copy `android/app/src/main/java/com/buzingbee/capture/` into the generated project
   (package `com.buzingbee` — match the id you init with).
2. Merge `android/app/src/main/AndroidManifest.additions.xml` into the generated manifest.
3. In `MainApplication.kt`, add the package:
   `add(com.buzingbee.capture.BBCapturePackage())`.
4. **Set the recorder path** in `RecordingFinder.RECORDER_PATH_HINT` once you've confirmed the
   standard phone model's recorder output folder. This is the one model-specific gap — verify
   it on the real device (architecture §1 / build-plan Phase 0).
5. Ensure the MDM grants the manifest permissions + battery-optimization exemption.

Not handled here: FCM push (Phase 3) and iOS (no call access).

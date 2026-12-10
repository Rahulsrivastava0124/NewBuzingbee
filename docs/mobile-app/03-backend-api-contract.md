# BuzingBee Field App — Backend API Contract

New endpoints on your existing Express/Mongoose backend. Reuse conventions: `{ success,
message, ... }`, `protectAdmin` + `requireCrm`, `storageService` (R2), `Counter`,
`utils/validate`. Calls are **device SIM** calls; the app captures call-log rows + recording
files and syncs them. Mount under **`/api/mobile`**.

**Headers**
```
Authorization: Bearer <jwt>
X-BB-Device-Id: <deviceId>
X-BB-Client: android
```
**Envelope:** ok → `{ success:true, ... }`; error → `{ success:false, message, fields? }`
(`utils/respond.js` sketch). Auth fail → 401 (`authMiddleware`).

---

## 0. Auth
### `POST /api/admin/login` *(exists)* → JWT.
### `POST /api/mobile/session/refresh` *(NEW, optional)* — fresh JWT; verify signature +
`passwordChangedAt` (like `adminForToken`); single-flight on client. Res `{ success, token }`.

## 1. Device
### `POST /api/mobile/devices/register`
`{ deviceId, model, osVersion, appVersion, fcmToken, mdmEnrolled, signedIn? }` → upsert `Device` for
`req.admin.id`. `signedIn:true` (sent right after an OTP sign-in) sets `lastLoginAt`.
Res `{ success, device:{ id, revoked } }`. Revoked → 403.
### `POST /api/mobile/devices/heartbeat`
Sent by the capture service after every sync pass (~15 min): ledger counts, permissions
(`callLog`, `audio`, `callPhone`, `notifications`, `location`, `backgroundLocation`),
`deviceName` (name set on the phone) and `location`
`{ lat, lng, accuracyM, at, place }` (null without permission; a bad fix keeps the old one).
Revoked → 403 (phone stops capture). Managers see it all on `GET /api/mobile/admin/devices`.
### `POST /api/mobile/devices/consent`
`{ accepted:true }` → `Device.consentRecordingAt = now`. Recording upload rejected without it.

## 2. Leads *(reuse + paging)*
### `GET /api/mobile/leads?cursor=&limit=&followUp=due` — scope/filters as web `getLeads`,
cursor-paged. Res `{ success, leads, nextCursor }`.
### `GET /api/mobile/leads/:id` *(reuse `getLead`)* — detail + `activities`.
### `POST /api/mobile/leads/:id/outcome`
`{ outcome, note?, stage?, nextFollowUpAt?, callRecordId? }` → append `call` activity + patch
fields; link `CallRecord` if given. Res `{ success, lead }`.

## 3. Call-log sync  ⭐
### `POST /api/mobile/call-logs`
Bulk-push newly discovered SIM call-log rows. **Idempotent** (unique `{device,sourceCallId}`).
- **Req:**
```json
{ "rows": [
  { "sourceCallId":"4412", "phone":"+9199...", "direction":"outbound", "callType":"outgoing",
    "startedAt":"2026-12-05T10:15:00Z", "durationSec":92, "simId":"sim1" } ] }
```
  Cap length (e.g. 200), like `importLeads`. `callType` is Android's call-log type
  (`incoming|outgoing|missed|voicemail|rejected|blocked|external|other`).
- **Server:** per row → `phoneLast10` → match `Lead` (last-10, scoped) → upsert `CallRecord`
  (skip if `{device,sourceCallId}` exists) with `result` from `callResult()`:
  `connected | not-answered | missed | rejected | blocked`. Android can't tell a declined
  outgoing call from one that rang out, so both are `not-answered`. No lead activity is
  added here; the agent's logged outcome (`/leads/:id/outcome`) does that, so a call is
  never counted twice.
- **Res (ledger-style, mirrors `importLeads`):**
```json
{ "success":true, "created":7, "duplicates":3, "matched":5, "unmatched":2,
  "results":[ { "sourceCallId":"4412", "callRecordId":"...", "leadId":"BB013", "matched":true } ] }
```

## 4. Recording upload (presigned → R2)
### `POST /api/mobile/recordings/presign`
- **Req:** `{ callRecordId, contentType, bytes }` (e.g. `audio/mpeg`, `audio/aac`, `audio/mp4`)
- **Guards:** device consent set; `callRecordId` belongs to this device/admin; `bytes` under
  cap (e.g. 50 MB); contentType in audio allow-list.
- **Server:** `getSignedUrl(PutObjectCommand)`, key `recordings/<admin>/<callRecordId>.<ext>`.
- **Res:** `{ success, key, url, expiresIn:300 }`
### Client `PUT`s the audio file straight to `url` (R2), no auth header.
### `POST /api/mobile/recordings/confirm`
- **Req:** `{ callRecordId, key }`
- **Server:** `HeadObject` (exists + size), create `Recording`, set `CallRecord.recording`.
  Reject if consent unset → 403.
- **Res:** `{ success, recordingId }`
### `GET /api/mobile/recordings/:id/url` — signed R2 GET for playback (scope-checked).
Res `{ success, url, expiresIn }`.

## 5. Recent calls + convert
### `GET /api/mobile/calls?cursor=&limit=&unmatched=1`
The **number list**. Res:
```json
{ "success":true, "nextCursor":"...",
  "calls":[ { "id":"...", "direction":"inbound", "phone":"+9199...", "startedAt":"...",
     "durationSec":64, "lead":{ "id":"...","leadId":"BB013","businessName":"Acme" }|null,
     "recording":{ "id":"...","ready":true }|null } ] }
```
`unmatched=1` → only `lead:null` rows (drives the **Convert to lead** button).
### `POST /api/mobile/leads/from-call`
- **Req:** `{ phone, callRecordId?, businessName?, contactPerson? }`
- **Server:** create `Lead` (`leadId = BB### via nextSequence`, owner = `req.admin.id`); if
  `callRecordId`, set `CallRecord.lead` + mirror its `call` activity onto the new lead.
- **Res:** `{ success, lead }` → the call row flips from "Unknown" to this lead.

## 6. Push (optional)
Assigned-lead / follow-up-due / call task → FCM to `Device.fcmToken` (not built yet).

## 6a. Call tasks (phase 3) — `CallTask`
A manager assigns "call this lead"; the agent's app lists it. Path is `/tasks`, not the
earlier `/calls/:id/ack`, because `/calls/:id` already means captured call records.

- `GET  /api/mobile/tasks` → `{ tasks }` — my open/seen tasks, soonest `dueAt` first.
- `POST /api/mobile/tasks/:id/ack` `{ status: "seen"|"done", outcome? }` → `{ task }`.
  Idempotent; only the assignee can ack.
- `POST /api/mobile/leads/:id/outcome` also closes my open tasks for that lead (`done` +
  `outcome`), so the normal call → outcome flow completes a task.
- Manager only (`super`/`admin`, else 403):
  - `GET  /api/mobile/admin/tasks?leadId=` → `{ tasks }` for one lead, newest first.
  - `POST /api/mobile/admin/tasks` `{ leadId, assigneeId?, note?, dueAt? }` → 201 `{ task }`.
    Assignee defaults to the lead's owner and must have CRM access.
  - `POST /api/mobile/admin/tasks/:id/cancel` → only while open/seen.

Task: `{ id, status: open|seen|done|cancelled, note, dueAt, outcome, seenAt, doneAt,
lead: { id, leadId, businessName, contactPerson, phone }, assignee, createdBy }`.

## 7. Indexes
```
Device:     { admin:1, deviceId:1 } unique
CallRecord: { device:1, sourceCallId:1 } unique   // idempotency
CallRecord: { admin:1, startedAt:-1 }             // recent-calls list
CallRecord: { phoneLast10:1 }                     // lead matching
CallRecord: { lead:1 }                            // unmatched filter: { lead:null }
Recording:  { call:1 } unique
```

## 8. Files to add (your repo naming)
```
routes/mobileRoutes.js
controllers/mobileController.js  (or deviceController / callController / recordingController)
models/Device.js  models/CallRecord.js  models/Recording.js
services/storageService.js       # + presignUpload / confirmUpload / getObject signed-url (sketch #1)
utils/respond.js  utils/paginate.js
controllers/*.check.js            # add to `npm test`, your existing style
```
Config/env: business constants only; no telephony keys needed for SIM calls. Recording
retention + R2 bucket/prefix via `config.js` + `.env` (R2 already configured).

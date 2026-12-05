# BuzingBee Field App — Documentation

Planning docs for an in-house Android call-tracking companion app for the BuzingBee sales
team. **Inspired by** the Leadzam app's design; built entirely on BuzingBee's own code,
backend and data (no Leadzam code/API/assets).

| # | Doc | What it covers |
|---|-----|----------------|
| 1 | [Product spec (PRD)](01-product-spec.md) | Users, features, flows, scope, non-goals, privacy |
| 2 | [Technical architecture](02-technical-architecture.md) | RN shell + native Kotlin core, data models, reliability |
| 3 | [Backend API contract](03-backend-api-contract.md) | New `/api/mobile/*` endpoints on the existing backend |
| 4 | [Build / dev plan](04-build-plan.md) | Phased milestones, effort, release |

## The one thing to internalize first
Agents call from the **device SIM** (normal cellular call). **Android can't let an ordinary app
record a cellular call** — so recording works only on **company-issued, MDM-managed phones**,
two ways (architecture §1): **B1 (recommended)** standardise one phone model, let its system
recorder capture both sides, and harvest the file; **B2** ship a privileged system app to
record in-app directly (needs device-image control). MDM alone does *not* unlock call recording
— it handles permissions/battery/persistence. A native Kotlin capture core reads the call log +
recording and syncs to the backend; unknown numbers get a **Convert to lead** button. **iOS is
out** (no call access, even managed).

Decide **B1 vs B2**, and **pick + test the phone model + MDM**, before Phase 2.

## Related
- Leadzam analysis that informed these: see the APK analysis delivered earlier in chat.
- Reusable backend patterns (presign upload, pagination, envelope, import ledger): the
  patterns sketch delivered earlier in chat.
- Backend lives in `../../Backend`, web admin in `../../AdminPanel`, the app will live in a new
  `../../BuzingBeeApp`.

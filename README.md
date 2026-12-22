# PandaFit backend

Multi-gym membership and RFID/QR access API. Node 20+, Express 5, MongoDB (Mongoose).

## Setup

```bash
cp .env.example .env      # set MONGODB_URI and both JWT secrets
npm install
npm run seed              # prints logins, IDs and the reader API key
npm run dev               # http://localhost:4000  (docs: /api-docs)
```

With Docker (includes MongoDB): `docker compose up`, then `docker compose exec api npm run seed`.
`.env` is still required for the secrets.

Scripts: `dev`, `start`, `seed`, `test`, `lint`. Tests use `mongodb-memory-server`,
which downloads a MongoDB binary on first run. All variables are documented in `.env.example`.

## API overview (`/api/v1`)

| Area | Routes | Auth |
|---|---|---|
| Auth | `/auth/register, login, refresh, me, change-password` | public / JWT |
| Admin | `/admin/gyms, users, analytics, readers, owners` | ADMIN |
| Gym | `/gyms`, `/gyms/me`, `/readers`, `/plans` | GYM_OWNER |
| Members | `/members`, `/rfid/*` | GYM_OWNER (approved gym) |
| Member app | `/me/*`, `/access/qr-token`, `/gyms/discover` | USER |
| Log | `/checkins` | GYM_OWNER, ADMIN |
| Hardware | `/hardware/*`, `/access/verify-qr` | `X-Device-Key` |

Every response is `{ success, data, error, meta }`.

`PATCH /members/:membershipId` bodies:
`{ "action": "extend", "endDate", "amountPaid?" }`, `{ "action": "cancel" }`, or
`{ "action": "renew", "amountPaid", "paymentMode", "planId?", "startDate?", "endDate?" }`.

## Behaviour to know

- Owners are created by an admin (`POST /admin/owners`). The first admin comes from the seed script;
  in production, create it directly in the database.
- Adding a new phone number returns a `temporaryPassword` once. Hand it to the member.
  There is no forgotten-password flow (it needs SMS/OTP).
- Date-only values are gym-local days: `endDate` includes the whole day.
- A card can be used at any gym where its holder has a membership. Only the issuing gym can
  block or unassign it. `WRONG_GYM` means: another gym's card, and no membership here.
- A card that is blocked or lost must be unassigned before it can be assigned again.
- Anti-passback is per member per gym and applies to RFID and QR together.

## Hardware integration

1. An admin creates the reader and stores the returned `apiKey` on the device.
2. Send it as `X-Device-Key` over HTTPS only.
3. Heartbeat every 30–60 s. A reader is shown OFFLINE after 2 minutes of silence.

```http
POST /api/v1/hardware/verify-access
X-Device-Key: pf_...
{ "cardUid": "04A1B2C3", "gymId": "...", "readerId": "..." }
```

Decisions are inside `data`, with HTTP 200 for both allow and deny:

```json
{ "success": true, "data": { "access": true, "action": "OPEN_DOOR", "durationMs": 3000 } }
```

Open the door **only** when `data.access === true`. Treat errors and timeouts as locked
(subject to your offline policy and fire-exit requirements).

`action: "ENROLL_PENDING"` means the tap was captured for card enrolment.

Reason codes: UNKNOWN_CARD, CARD_BLOCKED, CARD_LOST, CARD_UNASSIGNED, NO_MEMBERSHIP,
MEMBERSHIP_EXPIRED, MEMBERSHIP_NOT_STARTED, WRONG_GYM, ALREADY_INSIDE, GYM_NOT_APPROVED,
USER_INACTIVE, QR_INVALID, QR_EXPIRED, QR_USED. INVALID_DEVICE is HTTP 401 and is logged to the
server log, not the gym's check-in log.

**Offline mode.** `/hardware/sync` returns `{ cardUid, validFrom, validUntil }` entries (memberships
starting within 7 days). Enforce both times on the device. Upload results to `/hardware/sync-logs`
(max 500 per call) with a unique `eventId` each; retries are safe. A card blocked while a reader is
offline keeps working there until its next sync, so sync often and set a maximum cache age.

**QR scanners** send `{ qrToken, gymId }` to `/access/verify-qr` using a reader key.
Tokens last 60 s and are consumed by the first scan.

## Production checklist

Use HTTPS, set `CORS_ORIGINS` and `TRUST_PROXY`, restrict Atlas network access, and consider
disabling `/api-docs`. Rate-limit counters are in memory: use a shared store (e.g. Redis) if you run
more than one instance.

## Not included

Online payments, OTP/password reset, dispute handling, and per-gym configurable access rules
(anti-passback and door duration are global environment settings).

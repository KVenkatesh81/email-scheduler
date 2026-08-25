# Email Job Scheduler

Full-stack email scheduler: Node/TS/Express/BullMQ/Redis/MySQL/Prisma backend,
React/Vite/Tailwind frontend, Google OAuth login.

## 1. Setup & Run

### Prerequisites
- Node.js 18+
- Docker (for MySQL + Redis)
- A Google OAuth Client ID ([console.cloud.google.com](https://console.cloud.google.com) → APIs & Services → Credentials)
- A free Ethereal SMTP account ([ethereal.email/create](https://ethereal.email/create))

### Infra
```bash
docker compose up -d
docker compose ps   # both should show (healthy)
```

### Backend
```bash
cd backend
cp .env.example .env   # fill in JWT_SECRET, GOOGLE_CLIENT_ID, ETHEREAL_USER/PASS
npm install
npx prisma migrate dev --name init
npm run dev            # runs API (4000) + worker together via concurrently
```
Or run them separately: `npm run dev:api` and `npm run dev:worker` in two terminals
(useful for the restart-survival test below).

### Frontend
```bash
cd frontend
cp .env.example .env   # fill in VITE_GOOGLE_CLIENT_ID
npm install
npm run dev             # http://localhost:5173
```

**Codespaces note:** frontend and API get different forwarded subdomains, which
browsers treat as cross-site. `VITE_API_URL` must point at the backend's
forwarded URL (not `localhost`), `FRONTEND_ORIGIN` in the backend must match the
frontend's forwarded URL, and both must be added as Authorized JavaScript
Origins in Google Cloud Console. The auth cookie is set with
`SameSite=None; Secure` automatically when a `.github.dev` origin is detected.

### Restart-survival manual test
```bash
cd backend
npx tsx src/scripts/testSchedule.ts   # schedules a send ~30s out
npm run dev:worker                     # start worker
# within 30s: Ctrl+C the worker, then `npm run dev:worker` again
# it should still fire at ~the original time, not instantly and not never
```

## 2. Architecture

### Scheduling mechanism
- `POST /api/schedule` creates one `ScheduledEmail` row per recipient, then
  calls `enqueueScheduledEmail()`, which adds a BullMQ **delayed job** with
  `delay = scheduledAt - now`.
- **No cron anywhere.** BullMQ's delayed jobs live in Redis as sorted-set
  entries; the worker polls Redis for jobs whose delay has elapsed.

### Idempotency / restart-persistence
- The BullMQ job ID is the `ScheduledEmail.id` itself — deterministic and
  unique. Calling enqueue twice for the same row is a no-op (BullMQ rejects
  duplicate job IDs).
- The worker also checks `status === 'sent'` in MySQL before sending, as a
  second guard.
- Redis is configured with **AOF persistence** (`--appendonly yes` in
  `docker-compose.yml`), so delayed jobs survive a Redis container restart,
  not just a Node process restart.
- Worker shuts down gracefully on SIGTERM/SIGINT (`src/worker.ts`), letting
  BullMQ re-queue any job that was mid-processing rather than losing it.

### Rate limiting
- **Min delay between sends:** BullMQ worker-level `limiter: { max: 1,
  duration: MIN_DELAY_MS }`. This throttles how fast the worker *starts* new
  jobs, independent of `concurrency` (how many jobs can be in-flight at
  once). Trade-off: with `concurrency > 1`, a slow send can overlap with the
  next job's *start* even though starts are still spaced — chosen so a slow
  SMTP call doesn't stall the whole pipeline. Default `MIN_DELAY_MS=2000`.
- **Hourly cap:** `reserveHourlySlot()` does an atomic Redis `INCR` on
  `ratelimit:{senderId}:{YYYY-MM-DDTHH}`, safe across multiple worker
  processes (no in-memory counters). The key self-expires at the end of its
  hour. If the increment exceeds `hourlyLimit`, the slot is released
  (`DECR`) and the **same job** (same ID, not a new one) is moved forward
  via `job.moveToDelayed()` to the start of the next hour — preserving
  idempotency and rough ordering, without dropping or duplicating the job.

## 3. Feature Checklist

| Requirement | Status |
|---|---|
| Accepts send requests via API, stores in MySQL | ✅ |
| BullMQ delayed jobs, no cron | ✅ |
| Multiple senders, Ethereal SMTP | ✅ |
| Survives restarts | ✅ (manually verified, see above) |
| Idempotent (deterministic job ID + DB status check) | ✅ |
| Configurable concurrency/delay/hourly limit via env | ✅ |
| Redis-backed hourly limiter, multi-worker safe | ✅ |
| Reschedule (not drop) on hourly limit hit | ✅ |
| Google OAuth + JWT session cookie | ✅ |
| All 7 spec'd API endpoints | ✅ |
| Login page, Dashboard, Compose (per spec UI) | ✅ |
| Multi-email chip input + CSV/text upload | ✅ |
| Tiptap rich text editor w/ full toolbar | ✅ |
| Send Later popover w/ quick-picks | ✅ |
| Loading skeletons + empty states | ✅ |
| Toast-based error handling | ⚠️ Partial — inline error banners only, no toast system |
| Attachment thumbnail strip (UI) | ⚠️ UI collects files; not sent or persisted (see below) |

## 4. Assumptions & Shortcuts

- **`GET/POST /api/senders`** — not in the original endpoint list, but the
  Compose "From" dropdown needs a way to list/add senders, so this was added.
- **Attachments** — the spec's DB schema (`ScheduledEmail`) has no field for
  them, and Ethereal doesn't meaningfully validate real attachment delivery.
  The Compose UI collects files and shows the thumbnail strip, but they are
  **not** uploaded to the backend or included in the sent email. Flagged
  rather than guessed silently, per instructions — would need a
  `EmailAttachment` table + object storage (S3/local disk) + Nodemailer's
  `attachments` option to do properly.
- **Toasts** — form-level errors are surfaced as inline banners
  (Compose) instead of a toast/notification system. Same information reaches
  the user; a proper toast queue (e.g. for background events like "email
  sent" while browsing elsewhere) was not built out.
- **CSV lead parsing** — accepts either a real CSV or a newline/comma
  separated blob of addresses; any column/token matching a basic email regex
  is extracted and de-duplicated. No validation beyond regex shape (no
  MX/deliverability check).
- **"Delay between 2 emails"** — applied two ways: (1) staggers each
  recipient's stored `scheduledAt` by that many ms when a batch is created,
  so the UI reflects intended spacing immediately; (2) enforced for real at
  send time via the worker's rate limiter. If a user schedules recipients
  far apart in time already (e.g. via distinct `startTime`s), the stored
  stagger is skipped in favor of their explicit times — not applicable here
  since one `/api/schedule` call shares one `startTime`.
- **Dashboard doesn't auto-poll** — status changes (e.g. queued → sent)
  require clicking the refresh icon. A polling interval or websocket push
  was out of scope for the assignment window.
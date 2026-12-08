# AquaCore AI

A coach-controlled digital athlete development platform for a competitive swim
program. The Coach uploads and manages core athlete data, parents provide
limited daily updates, the system keeps a permanent history for every
swimmer, and AI/analytics/StrokeLab turn that data into performance
insights, technical analysis and monthly progress reports — with the Coach
as the final decision-maker throughout.

Every chart, alert, insight, and profile field on screen is computed live
from Postgres via Prisma — nothing in the UI is hardcoded.

## Stack

- **Next.js 16** (App Router, TypeScript), **Tailwind CSS v4** + shadcn-style components, **Recharts**
- **PostgreSQL** via **Prisma ORM**
- **Auth.js (NextAuth v5)**, credentials provider, JWT sessions, 3 roles (`COACH_ADMIN` / `PARENT` / `STUDENT`)
- **BullMQ + Redis** for background jobs (Excel import, StrokeLab analysis), with an automatic in-process fallback queue when Redis isn't reachable (see `src/lib/queue.ts`) — dev-friendly, non-durable across restarts
- **Local `/public/uploads`** file storage behind a small storage abstraction (`src/lib/storage.ts`) — swappable for S3-compatible storage later, and served with HTTP range support out of the box (needed for video scrubbing)
- **Claude API** (`@anthropic-ai/sdk`) for the AI Coach Assistant, AI-drafted monthly reports, and background alert generation
- **Python FastAPI + MediaPipe Pose** microservice for StrokeLab video analysis (`stroke-lab-service/`)
- **Vitest** for automated tests

## Getting started

```bash
npm install
cp .env.example .env      # fill in DATABASE_URL at minimum
npm run db:migrate        # apply Prisma migrations
npm run seed               # ~50 students, multi-month history for Rahul
npm run dev
```

Open http://localhost:3000. Demo logins (password for all: `AquaCore@123`):

| Role | Email |
|---|---|
| Coach / Admin | `coach@aquacore.ai` |
| Parent (Rahul) | `parent.rahul@aquacore.ai` |
| Student (Rahul) | `student.rahul@aquacore.ai` |

Four more students (Ananya, Vikram, Meera, Arjun) also have parent/student
logins following the same `parent.<firstname>@aquacore.ai` /
`student.<firstname>@aquacore.ai` pattern.

### Database

Postgres connection string goes in `DATABASE_URL` in `.env`. Any reachable
Postgres 14+ works — a local install, `docker compose up db`, or a hosted
instance (Neon, Supabase, RDS, etc.).

### Redis (optional)

If `REDIS_URL` isn't reachable at boot, background jobs (Excel import
processing, StrokeLab analysis) transparently fall back to an in-process
queue — same call sites, same behavior, just not durable across a server
restart. Fine for local dev; use real Redis (`docker compose up redis`) for
anything closer to production.

### StrokeLab service (Python)

StrokeLab's pose-estimation pipeline runs as its own FastAPI service —
MediaPipe has no first-class Node equivalent, so the Next.js backend calls
it over HTTP.

```bash
cd stroke-lab-service
python -m venv .venv
.venv\Scripts\activate        # Windows; `source .venv/bin/activate` elsewhere
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Set `STROKELAB_SERVICE_URL` in `.env` to point at it (defaults to
`http://localhost:8000`). Without it running, video uploads stay in
`PENDING`/fail gracefully — everything else in the app works independently.

### AI Coach Assistant / AI-drafted reports (optional)

Set `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`, default
`claude-opus-5`) in `.env`. Without a key, the AI Assistant shows a clear
"not configured" message instead of failing, and monthly report generation
falls back to a deterministic, fully data-grounded template instead of
AI-authored prose.

## Project structure

```
prisma/schema.prisma         full data model (see spec) — additive-only history
prisma/seed.ts                demo data generator
src/app/(coach)/...           coach dashboard, students, upload, analytics,
                               StrokeLab, observations, corrections,
                               competitions, reports, AI assistant, alerts, settings
src/app/(parent)/portal/...   parent portal (read-only + daily-entry form)
src/app/(student)/my/...      student portal (read-only, approved-only)
src/app/api/...               route handlers backing the above
src/lib/permissions.ts        the single source of truth for the role matrix —
                               every mutating route/action checks through here
src/lib/session.ts            server-side session guards (redirect-based for
                               pages, exception-based `requireCoachApi` etc. for
                               API routes, so unauthorized calls return a clean 403)
src/lib/excel-import/         Excel wizard backend: parsing, mapping, validation
src/lib/stroke-lab/           StrokeLab job: calls the Python service, stores results
src/lib/ai/                   Claude integration: chat context assembly, system
                               prompt, alert-scan thresholds, report drafting
stroke-lab-service/           Python FastAPI + MediaPipe Pose microservice
tests/                        Vitest: Prisma schema, permission matrix, Excel import
```

## Tests

```bash
npm run test
```

Covers: Prisma schema validity + generated-client shape, the full
permission matrix (including that non-coach roles are denied on
coach-only actions), and an end-to-end Excel import run against a real
workbook with both valid and intentionally-invalid rows.

## Non-functional notes

- History is **additive-only** — timings, physical/mental load, and body
  measurements are never overwritten, only appended as new dated rows, so
  every trend chart always reflects full history.
- Parent-submitted data is tagged `PARENT_ENTRY` and never silently merges
  into coach-entered data for the same date/field.
- Every AI-generated insight, alert, and report stores which underlying
  records it's based on (`sourceDataRefs` / structured context), so any
  claim on screen can be traced back to real rows.
- StrokeLab metrics are explicitly framed in the UI and code comments as 2D
  single-camera pose-estimation **estimates** — decision support for the
  coach, never ground truth.

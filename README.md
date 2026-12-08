<p align="center">
  <img src="docs/cover.svg" alt="AquaCore AI — Ananta Bodha Tech" width="100%" />
</p>

<p align="center">
  <strong>Coach-controlled athlete intelligence for competitive swimming</strong><br/>
  Built by <strong>Gouthami Lokare · Ananta Bodha Tech</strong>
</p>

<p align="center">
  <a href="https://aquacore-ai-9mrq.onrender.com/">Live portfolio demo</a> ·
  <a href="#demo-access">Demo access</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="DEPLOYMENT.md">Deployment guide</a>
</p>

## Overview

Swimming academies need a reliable way to connect training records, competition
results, technique observations and family feedback. AquaCore AI brings those
workflows together in one role-based athlete development platform. Coaches
retain final control of athlete decisions; parents and students see the
information relevant to them.

## Demo access

Open the [public demo](https://aquacore-ai-9mrq.onrender.com/). A free instance
may take a minute to wake up after inactivity.

| Role | Demo email | Scope |
| --- | --- | --- |
| Coach / admin | `coach@aquacore.ai` | Athlete records, analytics, reports and observations |
| Parent | `parent.rahul@aquacore.ai` | Linked athlete history and daily-entry workflow |
| Student | `student.rahul@aquacore.ai` | Own profile and approved information |

Use the role shortcuts on the public login page, or enter the sample account details manually.

**Demo password for all three roles:** `AquaCore@123`.

> Portfolio demonstration only, with fictional athletes. Never enter real
> athlete or personal information. Account changes and file uploads are
> disabled in the public demo.

## Live application screenshots

These are genuine screenshots captured from the deployed HTTPS application
on 8 December 2026. All displayed athlete records are fictional.

| Login — public demo role shortcuts | Coach dashboard — database-backed roster |
| --- | --- |
| ![Live login](docs/screenshots/login.jpg) | ![Live coach dashboard](docs/screenshots/coach.jpg) |
| **Parent portal — linked athlete progress** | **Student portal — read-only progress** |
| ![Live parent portal](docs/screenshots/parent.jpg) | ![Live student portal](docs/screenshots/student.jpg) |

## Key features

- **Role-based access:** distinct coach, parent and student portals with server-side permission checks.
- **Athlete management:** profiles, event timing history, physical records, training notes, and coach observations.
- **Performance analytics:** database-driven charts, competition trends, alerts and progress reporting.
- **Excel ingestion:** mapping, validation, background processing and actionable error logs (private/local configuration).
- **StrokeLab:** optional Python pose-estimation pipeline, technique observations and sample results in the public demo.
- **AI assistance:** optional Claude integration for coaching insights and draft reports; deterministic report templates without an API key.
- **Traceable history:** additive records distinguish parent entries from coach-entered information; the coach approves reports.

## Technology stack

| Layer | Technology |
| --- | --- |
| UI | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Recharts |
| Server | Next.js server actions and API route handlers |
| Data | PostgreSQL, Prisma ORM, migrations |
| Auth | Auth.js credentials, JWT sessions, bcrypt |
| Optional integrations | FastAPI, MediaPipe Pose, Claude API, Redis/BullMQ, object storage |
| Quality | Vitest |
| Demo hosting | Render free web service and PostgreSQL, Singapore |

## Architecture

```mermaid
flowchart TD
    C[Coach] --> W[Next.js role-based portals]
    P[Parent] --> W
    S[Student] --> W
    W --> A[Auth.js and API permission guards]
    A --> B[Server actions and services]
    B --> DB[(PostgreSQL via Prisma)]
    B -. optional .-> AI[Claude API]
    B -. optional .-> Q[Background queue]
    Q -. optional .-> V[FastAPI StrokeLab]
```

The public demo deploys the Next.js application and PostgreSQL. Dashed paths
represent optional integrations not enabled for the free portfolio environment.

## Local development

Requirements: Node.js 22, npm and PostgreSQL. Docker is optional for local
PostgreSQL and Redis.

```bash
git clone https://github.com/LokareGouthami2/AquaCore-AI.git
cd AquaCore-AI
npm ci
cp .env.example .env
# Set DATABASE_URL, DIRECT_URL and a unique local authentication secret.
docker compose up -d db
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Visit [localhost:3000](http://localhost:3000). Use a dedicated local test DB for
test runs; never point the tests or seed at a client database. The optional
video service is documented in [stroke-lab-service](stroke-lab-service/README.md).
See [.env.example](.env.example) for configuration. Never commit actual secrets.

## Testing

```bash
npm test
npx tsc --noEmit
```

The prepared release passed **24 automated tests** against an isolated local
PostgreSQL instance, including schema validation, role permissions, API guard
regression, password management, and Excel import. The production compilation
also completed successfully. All three demo roles were exercised locally. On the deployed release
(`81933d3`), all three demo-role sign-ins and sign-outs worked, the coach
dashboard loaded 50 fictional swimmers, parent and student progress views
rendered from PostgreSQL, the Auth.js session endpoint responded both signed
out and signed in, and a student attempting to open the coach dashboard was
redirected to the student portal. A second targeted run passed 14/14
schema/permission/API-guard tests; TypeScript and the Render build passed.

## Deployment and maintenance

Read [DEPLOYMENT.md](DEPLOYMENT.md). The isolated free Render Blueprint in
[render.yaml](render.yaml) provisions the web application and database with a
generated authentication secret. Commits to `main` trigger redeployment when the repository webhook is connected. If the latest commit is not deployed automatically, open the Render service dashboard and select **Manual Deploy → Deploy latest commit**.

- Free services may sleep; free usage is shared at workspace level. Outbound bandwidth and build minutes are also quota-limited; check billing settings before adding a payment method.
- Free Render PostgreSQL expires after 30 days. Preserve source code and
  recreate a fictional demo database when necessary; do not store client data here.
- The free demo does not run live Claude inference or live StrokeLab video
  processing; sample analysis is explicitly fictional.
- File storage on the free web instance is ephemeral.
- A real client rollout needs private access, durable and protected storage,
  backups, stronger operational controls, and a separate security and consent review.

## Developer

**Gouthami Lokare** · **Ananta Bodha Tech**

AI development · Full-stack development · Automation · Freelancing

[GitHub profile](https://github.com/LokareGouthami2)

The cover above is original illustrative artwork, not a product screenshot.

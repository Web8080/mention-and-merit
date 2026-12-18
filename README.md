# Mention & Merit

AI search visibility agency plus product platform, built on an honest promise: measurement, diagnosis, fixes that raise probability, and proof of movement.

AI visibility cannot be guaranteed. Answer engines change without notice, the same prompt can return different brands, and citations follow earned authority. Mention & Merit therefore measures where a brand is mentioned, cited and recommended against competitors, diagnoses why competitors win and which sources engines trust, turns gaps into fixes that raise the probability of being named, and proves movement with repeated sampling and confidence ranges instead of cherry-picked screenshots. The agency delivers audits and fixes. This product automates prompt tracking, citation intelligence, competitor benchmarking, accuracy checking, alerts, tasks and reporting.

> Demo data is illustrative and clearly labelled. No customers, outcomes or revenue are claimed in this repository.

![Mention & Merit dashboard](docs/assets/dashboard.png)

*The Mention & Merit dashboard home page, captured from the running app with seeded illustrative demo data. Visibility score, mentions, citations and sentiment, with the visibility trend against the closest competitor and scores by answer engine.*

## What is built

- White, full-width dashboard with mature charts, dated axes, grid, crosshair tooltips, legend and range selector
- Pages: Home, Assistant, Explore, Monitor, AI Visibility, Analyze, Sources, Competitors, Reports, Alerts, Tasks, Content, Shopping, Technical GEO, Attribution, Developers, Agency, Account
- Backend REST API with auth, roles, CRUD, overview, prompt research, prompt runs, assistant, CSV export and health endpoint
- SQLite persistence locally, JSON fallback, Postgres-ready schema in `migrations/postgres.sql`
- AI engine abstraction with offline mock provider and env-gated real provider adapter stubs
- Repeated sampling with confidence intervals, fan-out queries, citation taxonomy, sentiment drivers, accuracy checker against a brand fact base
- Seed demo workspace, brand, competitor, prompts, runs, mentions, citations, sources, alerts, tasks, reports, briefs, audits, products and segments
- Tests, lint, build check, GitHub Actions CI, Docker, Compose, Render, Fly and Vercel configs
- Full SDLC docs in `docs/`

## Run locally

Requirements: Node.js 22.5 or newer. No npm dependencies to install.

```bash
npm start
```

Open http://localhost:3000

Demo login:

- Email: `demo@mentionandmerit.example`
- Password: `demo-password-change-me`

Change demo credentials and `AUTH_SECRET` before any public deployment.

## Test, lint and build

```bash
npm run lint
npm test
npm run build
```

## Deploy

See `docs/deployment.md` for exact steps.

Fastest production-like routes:

- Docker: `docker compose up --build`
- Render: use `render.yaml`, set `AUTH_SECRET` and `DEMO_PASSWORD`, add persistent disk or Postgres
- Fly.io: use `fly.toml` and Dockerfile, mount a volume to `/app/data`, set secrets, deploy

Vercel config is included for evaluation. SQLite is not durable on Vercel, so use Postgres there. Cloudflare is best used for DNS, HTTPS and the marketing site, with this app on Render, Fly or a VPS, unless ported to Workers and D1.

## Environment

Copy `.env.example` values into your platform secret store. Do not commit secrets.

Key variables: `PORT`, `AUTH_SECRET`, `PROVIDER_MODE`, `DB_PATH`, `DEMO_EMAIL`, `DEMO_PASSWORD`, provider API keys.

## Mock vs real

Real and working now: frontend, API, auth, roles, CRUD, persistence, seed data, mock prompt runs, confidence maths, accuracy checks, taxonomy, exports, tests and deployment configs.

Mock or stubbed: AI provider answers in `PROVIDER_MODE=mock`, assistant narrative, attribution figures, scheduled delivery, real email, Slack and Teams alerts, GA4 and Search Console connectors, PDF generation, billing.

External steps still needed: domain purchase and DNS, Zoho email with SPF, DKIM and DMARC plus warming, real AI provider keys and terms review, pricing decision, licence decision before paid launch.

## SDLC map

- Requirements: `docs/prd.md`
- Architecture: `docs/architecture.md`
- Design: `docs/design-system.md`
- Data: `docs/data-model.md`
- API: `docs/api.md`
- Security: `docs/security.md`
- Testing: `docs/testing.md`
- Deployment: `docs/deployment.md`
- Operations: `docs/operations.md`
- Roadmap: `docs/roadmap.md`
- Full lifecycle: `docs/sdlc.md`

## Licence

All rights reserved. This public repository is published for review and deployment by Mention & Merit. No licence is granted to copy, modify, distribute or commercialise this code without written permission. A formal licence decision should be made before external contributors or paid customer deployment.

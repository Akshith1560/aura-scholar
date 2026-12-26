# Aura Scholar
[Start here in Antigravity](ANTIGRAVITY_HANDOFF.md)


[Open in GitHub Codespaces](https://codespaces.new/Akshith1560/aura-scholar) · [Deploy with Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAkshith1560%2Faura-scholar%2Ftree%2Fmain%2Ffrontend)
**Study planning and exam preparation for TG ECET diploma students.**

A two-hour session gives you 60 minutes for engineering, 30 for mathematics, and 15 each for physics and chemistry. Adjust the budget to see your own split.

Built with Next.js, TypeScript, FastAPI and PostgreSQL with pgvector. See the [roadmap](.agent/TASKS.md) for upcoming work.

TG ECET diploma students can choose a branch, set a study budget and download a plan weighted by section marks. The planner runs in the browser. The separate catalogue API provides syllabus units and solved questions.

## Run locally

Use Node 24, pnpm 11.25.0, Python 3.12, uv and Docker Compose v2.

```sh
docker compose up --build -d
curl http://localhost:18000/health
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Demo mode defaults to the bundled syllabus. Set NEXT_PUBLIC_DEMO_MODE=false and NEXT_PUBLIC_API_URL=http://localhost:18000 in frontend/.env.local before starting to use live data. The API uses a private Compose database with a development-only password. Stop services with `docker compose down` at the repo root.

## Verify

```sh
(cd backend && uv sync --locked && uv run ruff check app tests && uv run python -m pytest)
(cd frontend && pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm test:unit && pnpm build && pnpm exec playwright install chromium && pnpm test:e2e)
```

## Publish and deploy

1. Connect Render and Vercel to [Akshith1560/aura-scholar](https://github.com/Akshith1560/aura-scholar) and select the main branch.
2. Create a Neon PostgreSQL 16+ database. Use standard PostgreSQL connection strings with sslmode=require. Use the direct URL for migrations and the pooled URL for runtime. Ensure the migration role can install vector.
3. Import render.yaml as a Render Blueprint. Set DATABASE_URL, DIRECT_DATABASE_URL and CORS_ORIGINS (comma-separated web origins without trailing slashes). Confirm /health returns status ok and a pgvector version.
4. Import frontend/ as a Next.js project in Vercel. Set NEXT_PUBLIC_API_URL to the Render origin and NEXT_PUBLIC_APP_NAME to Aura Scholar. Set NEXT_PUBLIC_DEMO_MODE=false for live data. Update Render CORS_ORIGINS with the deployed HTTPS origin. The planner currently needs no API requests.
5. For nightly backups, add Actions secrets DIRECT_DATABASE_URL and BACKUP_GPG_PASSPHRASE. Keep a separate secure copy of the passphrase. Set the Actions variable ENABLE_BACKUPS to true. Run Database backup manually and verify the downloaded artifact with `gpg -d aura.dump.gpg | pg_restore --list`. Artifacts expire in 14 days.

See ANTIGRAVITY_HANDOFF.md for tutor provider settings. Never put private keys in the frontend.

### Managed build networks

If Docker reports an unknown certificate issuer and the host already trusts your network CA, pass the trusted bundle to BuildKit for dependency installation only.

```sh
docker build --secret id=ca,src=/etc/ssl/certs/ca-certificates.crt -t aura-scholar-api backend
docker compose up -d --no-build
```

## Exam catalogue

After Compose starts, open [API docs](http://localhost:18000/docs). Call `GET /api/v1/exams`, then use an ID with `GET /api/v1/exams/{exam_id}/tree`. Each tree includes the syllabus PDF link, four sections, official unit headings, selected study topics and four solved examples. Answer indexes are zero-based.

The 2027 preparation catalogue uses the [2026 syllabus](https://ecet.tgche.ac.in/UI/Syllabus.aspx) and [2026 section marks](https://ecet.tgche.ac.in/UI/Documents/Pattern%20of%20Examination.pdf). Review them when 2027 documents become available. Each subject's marks are split evenly across its units for planning. These estimates do not measure historical frequency. Topic labels are study aids, not a transcript of every syllabus item.

The [2025 paper archive](https://admission.aglasem.com/ts-ecet-2025-question-paper/) supplies ten distinct adapted examples. Shared questions 3, 52 and 87 reference the Chemical Engineering paper. Each branch also has its own question 103. Wording, difficulty ratings and solutions are editorial. Use the linked paper and question number to check the marked answer. This sample cannot establish five-year trends.

For integration tests on a disposable database, use the extra Compose file to bind PostgreSQL to localhost.

```sh
docker compose -f docker-compose.yml -f docker-compose.test.yml up --build -d
cd backend
export DATABASE_URL=postgresql://postgres:aura@127.0.0.1:15432/postgres
# Wait for the API health check to succeed before running these commands.
uv run alembic check
docker compose stop api
uv run python -m app.seeds.tg_ecet_seed
RUN_DB_TESTS=1 uv run python -m pytest
docker compose start api
```

## Learning engines and appearance

The Python functions under `backend/app/engines` calculate mastery, recall, review dates, priorities, study blocks and score projections. The current browser time slider still uses the section split. Personal histories and adaptive plans are not connected to the browser yet.

Select **Appearance** in the planner header to change theme or header transparency. Preferences stay in the current browser. High contrast and system settings that reduce transparency override the glass effect.

Select **Explore in 3D** in Exam breakdown to load the interactive ring. The flat version remains available without WebGL2 or with reduced motion. See the [Antigravity handoff](ANTIGRAVITY_HANDOFF.md) for private API setup, key handling, service boundaries, tests and the continuation plan.

## Study studio

Open /studio?branch=CSE to try four adapted past-paper questions with explanations and a score. Demo mode works without credentials. Live mode opens the private workspace for accounts, uploads, search and six tutor modes. Review the [setup and privacy notes](ANTIGRAVITY_HANDOFF.md) before using real data.

## Study cycle and deployment checks

- Set up a branch, study date and daily budget at /onboarding. The /planner timer uses blocks of up to 25 minutes. Redistribute untouched blocks or save the remaining schedule as text. Open /syllabus for the catalogue.
- In live mode, use /practice for a timed mixed drill, a chapter drill or an eight-question sprint. Each branch has four adapted examples and seven original exercises. A complete 200-question mock needs the full distribution of subjects. A year paper also needs one complete numbered source. Neither dataset ships here.
- After submitting, open /mistakes to diagnose missed questions, /flashcards for FSRS reviews and /analytics for performance and estimates. Use /tutor for explanations and /library for uploads.
- Production builds on HTTPS or localhost register a service worker. After the first successful install, an offline navigation opens /offline. The cache holds only the public practice sheet. Private tools and sync require a connection.

Before deploying a live build, back up the database. Apply Alembic through 005 and rerun the seed using the direct database connection. The seed is idempotent. Use same-site HTTPS subdomains for the API and frontend, set a stable JWT_SECRET on the server, and configure private storage before enabling uploads. Test /health, sign-in, a drill, a repeated submission, card review and logout with staging accounts. Verify that a second account cannot see the first account’s history. Keep the previous build available for rollback. Retain the additive schema on rollback to preserve review steps and saved attempts.

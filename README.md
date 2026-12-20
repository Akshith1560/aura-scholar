# Aura Scholar

**Study planning and exam preparation for TG ECET diploma students.**

A two-hour session gives you 60 minutes for engineering, 30 for mathematics, and 15 each for physics and chemistry. Adjust the budget to see your own split.

Built with Next.js, TypeScript, FastAPI and PostgreSQL with pgvector. See the [roadmap](.agent/TASKS.md) for upcoming work.

TG ECET diploma students can choose a branch, set a study budget and download a plan weighted by section marks. This first increment runs entirely in the browser. It uses the exam blueprint supplied in CODEX_MASTER_PROMPT.md. It does not yet estimate personal mastery or use historical paper data.

## Run locally

Use Node 24, Python 3.12, uv and Docker Compose v2.

```sh
docker compose up --build -d
curl http://localhost:18000/health
cd frontend
npm ci
npm run dev
```

Visit http://localhost:3000. The planner also works independently of Docker. The API uses a private Compose database with a development-only password. Stop services with `docker compose down` at the repo root.

## Verify

```sh
(cd backend && uv sync --locked && uv run ruff check app tests && uv run python -m pytest)
(cd frontend && npm ci && node --test plan.test.mjs && npm run lint && npx tsc --noEmit && npm run build)
```

## Publish and deploy

1. Connect Render and Vercel to [Akshith1560/aura-scholar](https://github.com/Akshith1560/aura-scholar) and select the main branch.
2. Create a Neon PostgreSQL 16+ database. Use standard PostgreSQL connection strings with sslmode=require. Use the direct URL for migrations and the pooled URL for runtime. Ensure the migration role can install vector.
3. Import render.yaml as a Render Blueprint. Set DATABASE_URL, DIRECT_DATABASE_URL and CORS_ORIGINS (comma-separated web origins without trailing slashes). Confirm /health returns status ok and a pgvector version.
4. Import frontend/ as a Next.js project in Vercel. Set NEXT_PUBLIC_API_URL to the Render origin and NEXT_PUBLIC_APP_NAME to Aura Scholar. Update Render CORS_ORIGINS with the deployed HTTPS origin. The planner currently needs no API requests.
5. For nightly backups, add Actions secrets DIRECT_DATABASE_URL and BACKUP_GPG_PASSPHRASE. Keep a separate secure copy of the passphrase. Set the Actions variable ENABLE_BACKUPS to true. Run Database backup manually and verify the downloaded artifact with `gpg -d aura.dump.gpg | pg_restore --list`. Artifacts expire in 14 days.

Remaining environment variables are reserved for later phases. Never put private keys in the frontend.

### Managed build networks

If Docker reports an unknown certificate issuer and the host already trusts your network CA, pass the trusted bundle to BuildKit for dependency installation only.

```sh
docker build --secret id=ca,src=/etc/ssl/certs/ca-certificates.crt -t aura-scholar-api backend
docker compose up -d --no-build
```

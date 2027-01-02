# Aura Scholar — AGENTS.md

## Stack
- `frontend/` — Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Vitest (unit), Playwright (E2E + axe-core accessibility). Package manager: pnpm 11.25.0 (Node 24+).
- `backend/` — FastAPI, Python 3.12+, PostgreSQL 16 + pgvector, alembic migrations, uv.

## Local commands
Run from the repo root unless noted.

Frontend (`cd frontend`):
- `pnpm install --frozen-lockfile` — install dependencies
- `pnpm dev` — dev server at http://localhost:3000
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm lint` — `eslint src`
- `pnpm test:unit` — `vitest run src`
- `pnpm build` — `next build --webpack`
- `pnpm test:e2e` — Playwright E2E (requires `pnpm exec playwright install chromium`)

Backend (`cd backend`):
- `uv sync --locked && uv run ruff check app tests`
- `uv run python -m pytest` — engine tests run without a database; catalogue/database tests need local PostgreSQL (see README "Verify", `docker-compose.test.yml`)

## Invariants — do not break
- **Immutable question IDs**: question IDs/numbers in `frontend/src/lib/exams/questions.json`, `practice.json`, `tracks.json`, `archive.json` (and backend `app/seeds/`) never change, are never reused for different content, and answer indexes stay zero-based.
- **Question validation**: imported local question packs are validated on load (unique question numbers, distinct options, valid answers, HTTPS-only source URLs) and invalid packs are rejected — the `validateQuestions()` equivalent lives in `frontend/src/lib/exams/import.ts`.
- **Progress preservation**: practice answers and user-uploaded packs live in the current browser tab only and clear on reload. Theme/glass preferences persist in `localStorage` (`aura-theme`, `aura-glass`) and survive reload.
- **Catalogues**: TG ECET diploma planner plus the international archive (GATE, SAT, EAMCET/AP EAPCET, UPSC, CDS, ESE, CAPF, CMS, IFS, IES and practice tracks) stay available.
- **Accessibility landmarks**: `<nav aria-label="Main navigation">`, `<main>`, `<footer aria-label="Site footer">`, heading hierarchy, and visible focus rings are retained on every page.

## Privacy & zero-cost rules
- Never put private keys or secrets in the frontend; `NEXT_PUBLIC_*` variables are public by design.
- Demo mode is the default (`NEXT_PUBLIC_DEMO_MODE=true`); no credentials or API calls are required for core study features.
- No personal data is collected or stored remotely; persistence is browser-local only.
- Never initiate or run production database backups; no production `DIRECT_DATABASE_URL`/`BACKUP_GPG_PASSPHRASE` handling locally.

## Branch & PR rules
- Never commit or push directly to `main`; branch from `main` (e.g. `design/meta-full-website`) and open a PR against `main`.
- Never force push.
- All gates must pass before merge: `pnpm typecheck`, `pnpm lint`, `pnpm test:unit`, `pnpm build`, and the E2E accessibility suite.

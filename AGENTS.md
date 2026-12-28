# AGENTS.md

# Aura Scholar

AI agent operating instructions for the `aura-scholar` repository. Read this before writing code, running tests, or opening PRs.

## Repository Purpose

Aura Scholar is an international exam-prep and study-workspace platform with a Meta-inspired product-merchandising design system. Monorepo with two workspaces:

- **`backend/`** — Python/FastAPI API (uv, SQLAlchemy, Alembic, pytest, ruff)
- **`frontend/`** — Next.js 16 React app (pnpm, vitest, Playwright, ESLint, Tailwind CSS)

## Stack

| Layer | Technology | Version | Location |
|-------|-----------|---------|----------|
| Backend | Python | >=3.12 | `backend/` |
| Backend framework | FastAPI | <1 | `backend/app/` |
| Backend DB toolkit | SQLAlchemy[asyncio] | >=2,<3 | `backend/app/` |
| Backend migrations | Alembic | <2 | `backend/` |
| Backend package manager | uv | latest | `uv sync` |
| Backend tests | pytest | latest | `backend/tests/` |
| Backend lint | ruff | latest | `uv run ruff check` |
| Backend format | ruff format | latest | `uv run ruff format --check` |
| Frontend | Next.js | ^16 | `frontend/` |
| Frontend package manager | pnpm | ^11 | `pnpm install` |
| Frontend unit tests | vitest | ^5 | `frontend/src/` |
| Frontend e2e tests | Playwright | ^1 | `frontend/tests/` |
| Frontend lint | ESLint | ^9 | `eslint src` |
| Frontend typecheck | tsc | ^5 | `tsc --noEmit` |
| Frontend build | next build | --webpack | `next build` |
| Design system | Meta-inspired | white canvas / cobalt blue | `DESIGN.md` |
| Deployment | Render | docker | `render.yaml`, `backend/Dockerfile` |

## Local Setup

### Prerequisites

- Python >=3.12 (with `uv`)
- Node.js >=22 (with `pnpm`)
- Git

### Backend (`backend/`)

```bash
cd backend
uv sync --locked
uv run pytest --tb=short
uv run ruff check app tests
uv run ruff format --check app tests
uv run alembic upgrade head
```

Run a single test file:

```bash
cd backend
uv run pytest tests/test_health.py -v
```

### Frontend (`frontend/`)

```bash
cd frontend
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm run lint        # eslint src
pnpm run test:unit   # vitest run src
pnpm run build       # next build --webpack
pnpm run dev         # next dev
```

Run frontend e2e tests:

```bash
cd frontend
pnpm run test:e2e    # playwright test
```

### Full verification (from repo root)

```bash
cd backend && uv run pytest --tb=short && uv run ruff check app tests && uv run ruff format --check app tests
cd ../frontend && pnpm run typecheck && pnpm run lint && pnpm run test:unit && pnpm run build
```

## Meta-Inspired UI Design Reference

The marketing-facing design follows the **Meta-inspired design system** documented in:

- `DESIGN.md` — full design token specification (colors, typography, layout, components)

### Key design principles

- **Stark white canvas** (`#ffffff`) as the default marketing surface.
- **Dual-CTA hero patterns**: black primary button + outlined secondary button per hero section.
- **Cobalt blue** (`#0064E0`) for in-product purchase actions.
- **Optimistic VF** wordmark/headline typeface — confident, product-merchandising voice.
- **Pill-shaped buttons** with 100px border-radius.
- **Generous card rounding**: 24-32px.
- **Tight three-tier text hierarchy**.
- **Full-bleed photographic product cards**.
- **Optimistic VF** for all display/heading tiers (ss01, ss02 font features).
- Letter-spacing: negative (-0.14px to -0.16px) on body text.

### Color tokens (from DESIGN.md)

| Token | Value | Use |
|-------|-------|-----|
| `primary` | `#0064E0` | In-product purchase actions, links |
| `canvas` | `#FFFFFF` | Default marketing canvas |
| `ink` | `#1C1E21` | Default UI body text on light surfaces |
| `ink-deep` | `#0A1317` | Deep text for headings |
| `surface-soft` | `#F1F4F7` | Secondary surface |
| `hairline` | `#CED0D4` | 1px borders |
| `success` | `#31A24C` | Success states |
| `attention` | `#F2A918` | Attention/warning states |
| `critical` | `#E41E3F` | Critical/error states |

When modifying UI components, reference `DESIGN.md` tokens directly (`#0064E0`, `#FFFFFF`, `#1C1E21`, etc.).

## Safety & Cost Guardrails

### External AI providers

External AI providers (OpenAI, Anthropic, Gemini, etc.) must never be called during tests. Tests use mock providers and synthetic fixtures only. No live network calls are made in any test suite.

### Secrets

- Never commit real API keys, passwords, or tokens to the repository.
- Use `.env.example` as a template; create `.env` locally with dummy values.
- `JWT_SECRET` is auto-generated on Render (`generateValue: true`).
- `CORS_ORIGINS`, `DATABASE_URL`, `DIRECT_DATABASE_URL` must be set explicitly for production.

### Database

- SQLAlchemy async with Alembic migrations.
- `DATABASE_URL` must be configured for PostgreSQL in production.
- Local development defaults to in-memory/test configuration where available.

### Rate limits & payload

- Respect rate limits on all API endpoints.
- No payload size limits defined in code; be mindful of request body sizes.

## Pull Request Checklist

Before opening a PR:

- [ ] Backend: `uv run pytest --tb=short` passes
- [ ] Backend: `uv run ruff check app tests` passes
- [ ] Backend: `uv run ruff format --check app tests` passes
- [ ] Frontend: `pnpm run typecheck` passes
- [ ] Frontend: `pnpm run lint` passes
- [ ] Frontend: `pnpm run test:unit` passes
- [ ] Frontend: `pnpm run build` passes
- [ ] `git diff --check` is clean (no whitespace or conflict markers)
- [ ] No secrets or API keys committed
- [ ] No external AI provider enabled in test configuration
- [ ] Design system tokens referenced from `DESIGN.md` for any UI changes
- [ ] PR targets `main` branch; not a draft unless work is in progress

## Emergency Contacts / Handoff

- `ANTIGRAVITY_HANDOFF.md` — project handoff and continuation notes
- `CODEX_MASTER_PROMPT.md` — codex master prompt and agent instructions
- `SECURITY.md` — security policy
- `EXAM_LIBRARY.md` — exam library documentation

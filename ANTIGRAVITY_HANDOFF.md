# Aura Scholar · Antigravity handoff

**Start here.** Clone the public repository, open its root, read this file and inspect `git status -sb` before editing. Use the current main branch as the source of truth. Preserve any local edits. This is a Next.js web app and a FastAPI service for TG ECET study planning.

```sh
git clone https://github.com/Akshith1560/aura-scholar.git
cd aura-scholar
git log -8 --oneline
```

GitHub hosts the source, data, migrations, tests and reproducible dependency manifests. No ZIP transfer is required. Node 24, pnpm 11.25.0, Python 3.12 and uv are the development tools. Install the exact packages for your platform from frontend/pnpm-lock.yaml and backend/uv.lock. Do not commit credentials, local databases, student uploads, node_modules or .venv.

```sh
(cd frontend && pnpm install --frozen-lockfile && pnpm exec playwright install chromium)
(cd backend && uv sync --locked --python 3.12)
(cd frontend && pnpm dev)
```

Open http://localhost:3000. Demo mode requires no API or keys. Use a second terminal for the API. See [README](README.md) for Docker, CI, Vercel and Render instructions.

## History by commit date

| Date | Commits | What changed and how |
|---|---|---|
| 2026-12-20 | ac5ce41, 64303df | Bootstrapped the planner, CI, Docker, Render and Vercel. Added health retries while Alembic starts. |
| 2026-12-20 | e968a70 | Added PostgreSQL learning schema, pgvector and seven seeded branches. UUIDs are deterministic. An API tree contains four solved examples. |
| 2026-12-20 | a6346dd | Implemented pure mastery, FSRS-5, priority, planner and projection functions under backend/app/engines. No personal dashboard wiring yet. |
| 2026-12-20 | 004b844, 1dfd1be | Added pnpm, Codespaces, browser and Lighthouse tests, catalogue and persistent appearance controls. |
| 2026-12-21 | 9550284, 996de4d | Prerendered the demo catalogue and deferred live validation. The server validates public env settings before rendering. |
| 2026-12-21 | cdea102 | Added adaptive glass controls and contrast fallbacks. CI passed. Lighthouse measured 98 performance, 100 accessibility, 96 best practices and 100 SEO in that run. |

## Read before changing behavior

- [Product brief](CODEX_MASTER_PROMPT.md) and [frontend brief](agent-docs/FRONTEND_BRIEF.md) describe goals. Check the code and task ledgers for implemented features. See [.agent](.agent) and [agent-docs](agent-docs).
- Keep frontend/src/lib/syllabus.json identical to backend/app/seeds/syllabus.json. The 2027 preparation catalogue uses 2026 syllabus sources and ten distinct adapted 2025 examples. Unit weights are even planning estimates. No measured five-year trends.
- frontend/src/app/planner.tsx controls branch choice, section minutes and downloads. frontend/src/app/catalogue.tsx switches between bundled data and the live API. Personalization engines are Python-only. Keep deterministic scoring in Python.
- The repository is public. Reading requires no invitation. Antigravity needs its own GitHub authorization to push. No external editor has been granted access to an account or secrets.

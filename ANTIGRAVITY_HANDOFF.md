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

## 2026-12-28 · South African NSC

Continued PR #20 from 99b40ff. Added a Grade 12 mathematics practice track and 44 bilingual archive entries. The language selector changes all attached documents together. See [source checks and rebuilding](EXAM_LIBRARY.md#south-african-national-senior-certificate) and scripts/test_index_nsc.py. Use feature/world-papers until merged or handoff/nsc-papers for this snapshot. Next review the five excluded pairs and extend the subject and year selection.

## 2026-12-28 · Türkiye, South Africa and Brazil

Continued PR #20 from 9421af6 on feature/world-papers. Added scripts/index_regional.py, regional.json, accent-insensitive paper search and tests for multilingual selection and source matching. Read [rebuild and coverage notes](EXAM_LIBRARY.md#türkiye-south-africa-and-brazil). The latest snapshot is on handoff/regional-papers. Next retry the eight SAMF translations and cover additional African and Middle Eastern entrance exams. Continue to distinguish linked documents from locally worked questions.

## 2026-12-28 · European mathematics and US physics

Continued PR #20 from 02faf0e. scripts/index_atlantic.py matches AAPT paper and answer links within each entry and groups EGMO translations by edition and day. The archive searches language names and keeps the PDF selector local to each paper. See [verification and source notes](EXAM_LIBRARY.md#europe-and-north-america). The latest package branch is handoff/atlantic-papers. Next check alternate language downloads and expand to additional regions, including Africa and the Middle East.

## 2026-12-28 · New Zealand and Indian olympiads

PR #20 now includes the Otago practice track, HBCSE paper archive, publisher notices and verification of linked solution PDFs. The importer reads saved listings and shares PDF checks with index_pacific.py. See [source and reproduction notes](EXAM_LIBRARY.md#science-olympiads-and-junior-mathematics). Use feature/world-papers until merged, or handoff/olympiad-papers for this snapshot. Next review IOQ Part II variants and the unavailable VCE papers before expanding to more authorities.

## 2026-12-28 · Japan and Australia

Continued PR #20 on feature/world-papers. Added 72 MEXT and 58 VCE paper links, shared key matching, document filters and scripts/index_pacific.py. See [rebuild and review instructions](EXAM_LIBRARY.md#asia-and-oceania). The handoff/pacific-papers snapshot supersedes handoff/world-papers. Retry 224 VCE candidates and review actual content before adding question-level grading. The counts describe documents, not unique sittings.

## 2026-12-28 · International archive pilot

Started feature/world-papers from c6aa215 after PRs #17 and #18. Use /exams → Paper archive → Exam country. scripts/index_world.py reads local official listings. The server combines world.json and archive.json through papers.ts. No migration or new dependencies. See [sources, verification and rebuild steps](EXAM_LIBRARY.md#international-archive-pilot).

Next check Inep download availability and unmatched keys, index earlier Waterloo pages, then expand to additional authorities. Keep a separate count of linked documents, individually indexed questions and reviewed solutions. The previous handoff ZIP predates this change. Use the Git branch directly.

## 2026-12-27 · Paper coverage and shortcuts

PRs #15 and #16 are on main at 6b0813e. Until merged, use feature/paper-coverage for this work. The handoff/paper-coverage branch holds the source ZIP, Git bundle and SHA256SUMS.txt for this snapshot.

- 68826b4 added publisher metadata from six listings, NEET 2020 G1 problems 1–4 with worked methods and a signed-in, rate-limited explanation endpoint. No migration or dependency change. See [coverage, sources and configuration](EXAM_LIBRARY.md).
- Rebuilt the GATE index using printed question headings before trying less strict numbering. Added alternative key sets, negative intervals, paper type filtering and regression tests. Run backend/.venv/bin/python -m pytest scripts/test_index_gate.py alongside the normal checks. The live Playwright test and API integration test simulate model responses.
- Next review GATE EY 2022 Q51 (ambiguous punctuation), audit publisher copies and expand worked solutions from verified releases. The archive links out to papers. It does not contain a complete historical question bank.

## 2026-12-27 · Multi-exam library

Start from feature/exam-library if it is still under review. It builds on main 13ea816 and keeps the current design. PR #2 and the separate backend hardening work have independent histories. Resolve overlaps in the planner and studio when combining branches.

- 8b92dfe introduced /exams, server-side paper filtering, local question packs, worked shortcuts and a tutor instruction to explain when a shortcut applies.
- 5344c6e added AP EAPCET and JEE Main paper links. d858647 aligned the GATE question selector with printed question numbers and added a reproducible page and key indexer.
- The mental maths trainer generates examples for six techniques. Content, tests and source updates are documented in [EXAM_LIBRARY.md](EXAM_LIBRARY.md). No database migration or additional dependencies are needed.
- Next, review the ungraded GATE rows, source additional official releases for uncovered tracks and validate new syllabi and scoring rules before enabling cross-exam planning. Keep practice tests distinct from administered papers.

## 2026-12-21 · Phase 4

Open /studio?branch=CSE for a four-question drill with feedback and retry. The private studio replaces the drill when built with NEXT_PUBLIC_DEMO_MODE=false and NEXT_PUBLIC_API_URL pointing to the API origin. Use the account and worker setup below. Use same-site HTTPS origins for cookie sessions in staging. This phase reuses existing database tables.

- 259d8d8 added owner-scoped tutor threads, six modes, image questions and optional cited retrieval. FastAPI selects learning tools and streams server-sent events. Only completed exchanges enter history.
- f65d530 connected sign-in, verification, upload jobs, search, extracted suggestions, conversation history, dictation and playback. f449280 fixed the Playwright request mock. 23bb44d adds blank-input validation and waiting feedback. Scope alert tests to the form because Next.js adds a second alert for navigation.
- Set GEMINI_API_KEY on the backend for the default tutor, or LLM_PROVIDER=openai with OPENAI_API_KEY. LLM_PROVIDER=auto allows fallback across both services. Restart the API after configuration. Requests can cost money. Selected images, questions and recent messages leave the server. Including notes sends matching excerpts even with document indexing AI disabled. Start a new thread to exclude previous context. Browser dictation may use an external speech service.
- [CI](https://github.com/Akshith1560/aura-scholar/actions/runs/50868768796) and [Lighthouse](https://github.com/Akshith1560/aura-scholar/actions/runs/50868768850) passed at f449280. CI checks PostgreSQL isolation, interrupted responses, mobile practice and a simulated private session. Reproduce the two frontend builds with the web job in .github/workflows/ci.yml. Live providers and deployment remain unverified.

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

## 2026-12-21 · Phase 3 handoff

| Commit | What changed | Where to continue |
|---|---|---|
| b1d3cee | Published this guide, the frontend brief and the two dependency lockfiles. | Always install from the lockfiles. GitHub provides the project source and registries provide platform-specific binaries. |
| dc4ae4a | Added Argon2 passwords, session-bound JWTs, single-use refresh tokens, email codes, object storage and the queue worker. | backend/app/api/v1/auth.py, ingestion.py, backend/app/storage.py and backend/app/ai |
| d723a4d | Added the opt-in 3D breakdown, rotation controls and browser tests. Isolated the container and test workers to prevent two processes with different storage from claiming the same upload. | frontend/src/components/spatial and tests/e2e/break-ui.spec.ts |
| b049026 | Added schema-validated private question suggestions with document page numbers and optional topic links. | backend/app/ai/papers.py and Alembic revision 004 |

The follow-up includes provider contract tests, Compose settings and credential-safe validation errors. Use `git log -1 -- ANTIGRAVITY_HANDOFF.md` to identify the last documentation update.

### Start the API

From the repository root, use a disposable development secret. Keep a stable, randomly generated secret of at least 32 characters in the deployment secret manager. Never put keys in NEXT_PUBLIC variables.

```sh
export JWT_SECRET="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
docker compose up --build -d
curl --retry 15 --retry-all-errors --retry-delay 3 -fsS http://localhost:18000/health
```

The container applies Alembic through 004, seeds the public catalogue and starts the worker. Open http://localhost:18000/docs for the API contract. The public catalogue works without a JWT secret. Private routes return 503 when it is missing. Use HTTPS with same-site frontend and API origins for secure cookies and set CORS_ORIGINS to the exact frontend origin. Separate vercel.app and onrender.com origins are cross-site. Put a reverse proxy in front or use sibling custom domains before wiring browser credentials.

1. Register with name, email and a 12–256 character password at POST /api/v1/auth/register. Login creates a 15-minute access JWT and a 14-day HttpOnly refresh cookie. POST /refresh consumes the previous credential. POST /logout revokes the active session. The optional /magic-link endpoint emails a code for existing accounts. POST /verify consumes it within ten minutes. Set RESEND_API_KEY and EMAIL_FROM to enable delivery.
2. Find an exam UUID with GET /api/v1/exams. Send multipart file, exam_id and doc_type to POST /api/v1/ingestion/upload. Use notes, textbook, syllabus or pyq. Maximum 8 MiB, 40 unlocked PDF pages, 300,000 characters. Start with a UTF-8 text file. Poll GET /api/v1/ingestion/jobs/{job_id} every few seconds. Retry failed jobs with POST /api/v1/ingestion/jobs/{job_id}/retry.
3. Search GET /api/v1/ingestion/search with exam_id and q. Results include the source UUID and page. PostgreSQL English full-text search runs locally. With AI enabled the API also uses 768-dimensional cosine similarity and reciprocal rank fusion. Use GET /api/v1/ingestion/jobs/{job_id}/candidates to read unverified private PYQ suggestions.
4. Local Compose persists originals in the uploads volume. Hosted storage requires STORAGE_BACKEND=r2 or s3 plus R2_BUCKET, R2_ENDPOINT and storage credentials as appropriate. Configure AWS_REGION for S3. All workers must share the same store. A container's temporary directory is not durable on Render.
5. ENABLE_DOCUMENT_AI defaults to false. Only enable with GEMINI_API_KEY and consent to send uploads, extracted text and search terms to Gemini. Scans and photos require this for transcription. Validate output against the original paper. The public catalogue and historical metrics exclude model suggestions.

### Verify on a clean checkout

```sh
(cd frontend && pnpm typecheck && pnpm lint && pnpm test:unit && pnpm build && pnpm test:e2e)
(cd backend && uv run ruff check app tests && uv run python -m pytest --cov=app.engines --cov-fail-under=91)
docker compose -f docker-compose.yml -f docker-compose.test.yml up --build -d
curl --retry 15 --retry-all-errors --retry-delay 3 -fsS http://localhost:18000/health
docker compose stop api
(cd backend && export DATABASE_URL=postgresql://postgres:aura@127.0.0.1:15432/postgres && uv run alembic check && RUN_DB_TESTS=1 uv run python -m pytest tests/test_database.py tests/test_documents.py tests/test_tutor.py)
docker compose start api
```

Use a disposable PostgreSQL database for the integration suite. It creates test accounts. The worker in the test process reads a temporary store. Keep the container worker stopped during this suite.

- [CI at d723a4d](https://github.com/Akshith1560/aura-scholar/actions/runs/50772106026) passed 11 Playwright tests and the hosted PostgreSQL suite. A local duplicate run hit a 60-second timeout at 1280px. Check the hosted artifacts and rerun on the target device. Browser tests allow the flat fallback when WebGL2 is unavailable.
- [Lighthouse at d723a4d](https://github.com/Akshith1560/aura-scholar/actions/runs/50772105832) recorded performance 99, accessibility 100, best practices 96, SEO 100 and CLS 0. This measured the default page, not sustained 3D frame rate.
- [Latest workflows](https://github.com/Akshith1560/aura-scholar/actions) cover the current revision. Live Resend, object storage and Gemini have not been exercised with real credentials. Provider tests simulate responses.

### Next work for Antigravity

1. Implement the Phase 5 simulator and review API. Start with timed attempts, owner isolation, server grading and repeat submission tests. Keep the four-question demo separate.
2. Before accepting public uploads, add a proxy body-size limit, sandboxed parsing, malware screening, retention/deletion controls and shared rate limits. Current throttling is per process. Review cross-site deployment, provider consent and costs. Test real PDFs with mixed image and text pages. Do not promote extracted candidates without review.
3. Connect persisted mastery and FSRS state to the authenticated planner. Add safe math rendering and verify live citations with synthetic documents. Frontend Phase 4 starts motion primitives. Refer to the briefs for their distinct phase numbers.
4. Keep this file dated. Record actual command results, migration changes and any configuration changes before handing off again.

# CODEX MASTER BUILD PROMPT — AURA SCHOLAR (AI STUDY TUTOR, GUIDER & EXAM INTELLIGENCE PLATFORM)

> **How to use this prompt with Codex:** Paste this entire document (or commit it to your repository as `CODEX_MASTER_PROMPT.md` and instruct Codex: *"Read `CODEX_MASTER_PROMPT.md` and execute Phase 0 through Phase 8 autonomously, committing clean, tested, production-ready code at every phase."*)

---

## 1. ROLE, MISSION & NON-NEGOTIABLE STANDARDS

You are a **Principal Full-Stack Architect, AI Systems Engineer, and Staff Product Designer**. Your mission is to design, architect, build, test, and prepare for 100% cloud deployment a flagship, futuristic, production-grade **All-in-One AI Study Tutor, Strategic Guider, Recommender, and Exam Intelligence Platform** codenamed **Aura Scholar**.

**Core Vision:** Aura Scholar is NOT a generic chat wrapper. It is a **true AI Teacher** that knows the exact syllabus, chapter-by-chapter historical exam weightage, recurring Previous Year Question (PYQ) patterns, and the student's live cognitive mastery and forgetting curve. It proactively tells the student *what to study today, which subjects and chapters carry the highest ROI, why they keep losing marks, how to fix conceptual gaps through Socratic tutoring, and adapts the entire plan in real time*.

**First-Class Seed Exam Blueprint:** The platform must be **exam-agnostic** (supporting any competitive, entrance, university, or certification exam), and must ship pre-seeded with a complete, accurate **TG ECET (Telangana Engineering Common Entrance Test — Diploma Engineering Stream)** blueprint:
- **Total Marks & Questions:** 200 MCQs, 200 Marks, 180 Minutes (54 seconds/question average).
- **Marking Scheme:** +1 mark for correct answer, 0 negative marking.
- **Section Split:** Core Engineering Specialization (100 marks / 50%), Mathematics (50 marks / 25%), Physics (25 marks / 12.5%), Chemistry (25 marks / 12.5%).
- **Tie-Break Priority:** Total Marks → Core Engineering Marks → Mathematics Marks → Physics Marks.
- **Supported Diploma Branches (extensible):** ECE, CSE, EEE, Mechanical, Civil, Chemical, EIE.

**Non-Negotiable Engineering Rules:**
1. **Zero Placeholders / Zero Stubs:** Every API endpoint, database model, migration, UI screen, chart, and algorithm must be fully implemented and functional. No `TODO`, `pass`, `mockData` left in production paths, or dead buttons.
2. **100% Cloud-Native & On-The-Go Ready:** Built as a GitHub-hosted monorepo configured for seamless cloud deployment (Vercel Frontend PWA + Render Docker Backend + Neon PostgreSQL with `pgvector` + Cloud Object Storage) so the student can study from phone, tablet, or desktop anywhere.
3. **Deterministic Math + Agentic AI:** Never let the LLM guess chapter weightage, mastery scores, or spaced-repetition dates. Compute all priority rankings, FSRS-5 intervals, and readiness analytics deterministically in Python, and expose them to the AI Teacher via structured tool-calling.
4. **Multi-Agent Continuity:** Maintain a dedicated `.agent/` directory (`ARCHITECTURE.md`, `DECISIONS.md`, `CHANGELOG.md`, `TASKS.md`) updated at the end of every phase so any human or AI agent can immediately understand repo state.

---

## 2. CLOUD-NATIVE ARCHITECTURE & TECH STACK

Build a clean monorepo optimized for zero-friction cloud hosting and automatic GitHub CI/CD:

| Layer | Technology | Purpose & Cloud Hosting |
| :--- | :--- | :--- |
| **Frontend (Web + Mobile PWA)** | Next.js 15+ (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Recharts, KaTeX, Lucide Icons | Deployed on **Vercel** (`frontend/` root). Configured as an installable Progressive Web App (PWA) with offline caching for flashcards, formula sheets, and today's study plan. |
| **Backend API & AI Engine** | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic, HTTPX, Tenacity | Containerized (`Dockerfile` + `start.sh`) and deployed on **Render** (`render.yaml` Blueprint). Supports Server-Sent Events (SSE) for low-latency token streaming. |
| **Primary Database & Vector Store** | PostgreSQL 16+ with `pgvector` extension | Hosted on **Neon** (serverless Postgres). Single unified database storing relational syllabus/mastery data AND dense vector embeddings (`VECTOR(768)` / `VECTOR(1536)`) with HNSW indexes. |
| **LLM & Multimodal AI** | Provider-abstracted AI Gateway (`google-genai` Gemini 2.5 Flash / Pro primary + OpenAI-compatible fallback via env vars) | Powers Socratic tutoring, PDF/PYQ multimodal parsing, structured JSON extraction, mistake forensics, and flashcard generation. |
| **File & PDF Storage** | S3-compatible Cloud Object Storage (Cloudflare R2 / Supabase Storage) with local fallback for dev | Stores uploaded syllabus PDFs, PYQ question papers, textbooks, handwritten note photos, and generated study exports. |
| **Background Jobs** | FastAPI `BackgroundTasks` + Postgres-backed persistent job queue table (`ingestion_jobs`) | Handles multi-page PDF parsing, chunking, embedding, and PYQ tagging reliably without requiring a paid external broker. |
| **Auth & Security** | Email Magic Link / OTP (Resend API) + Passwordless/Password Auth, JWT in `HttpOnly; Secure; SameSite=Lax` cookies, Refresh Token rotation, Argon2id hashing | Production-grade authentication with strict CORS, per-user rate limiting, and row-level ownership checks on every query. |
| **CI/CD & Backups** | GitHub Actions (`.github/workflows/`) | Automated lint, typecheck, `pytest`, Docker build verification, and scheduled encrypted `pg_dump` backups. |

---

## 3. REPOSITORY STRUCTURE

Scaffold the repository with this exact, clean monorepo layout:

```text
aura-scholar/
├── .agent/
│   ├── ARCHITECTURE.md          # Living system architecture & data flow
│   ├── DECISIONS.md             # ADRs (Architecture Decision Records)
│   ├── CHANGELOG.md             # Phase-by-phase progress log
│   └── TASKS.md                 # Live checklist of milestones
├── .github/
│   └── workflows/
│       ├── ci.yml               # Backend pytest + ruff + Frontend tsc/lint/build
│       └── db-backup.yml        # Scheduled GPG-encrypted Neon pg_dump backup
├── backend/
│   ├── Dockerfile
│   ├── start.sh                 # Runs alembic upgrade head && uvicorn
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/versions/        # Clean linear migration chain
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, lifespan, middleware, /health
│   │   ├── core/                # config.py, security.py, database.py, logging.py, rate_limit.py
│   │   ├── models/              # SQLAlchemy 2.0 ORM models (all tables below)
│   │   ├── schemas/             # Pydantic v2 request/response DTOs
│   │   ├── engines/
│   │   │   ├── priority_engine.py   # Deterministic Chapter Priority & ROI math
│   │   │   ├── fsrs_engine.py       # FSRS-5 Spaced Repetition scheduler
│   │   │   ├── mastery_engine.py    # Rolling accuracy, speed, confidence & decay
│   │   │   ├── planner_engine.py    # Adaptive daily/weekly schedule generator & rebalancer
│   │   │   └── predictor_engine.py  # Exam Readiness Score & Projected Marks engine
│   │   ├── ai/
│   │   │   ├── gateway.py           # Provider-agnostic LLM + Embedding client
│   │   │   ├── prompts.py           # 6 Teacher Mode system prompts & rubrics
│   │   │   ├── tools.py             # Tool-calling bindings for the AI Teacher
│   │   │   ├── rag.py               # Hybrid search (pgvector cosine + Postgres full-text BM25 + RRF)
│   │   │   └── ingestion.py         # Multimodal PDF/PYQ/Notes parser & auto-tagger
│   │   ├── api/v1/
│   │   │   ├── auth.py
│   │   │   ├── exams.py             # Exams, subjects, chapters, weightage heatmaps
│   │   │   ├── ingestion.py         # Upload syllabus/PYQs/notes, track job progress
│   │   │   ├── planner.py           # Priority queue, daily plan, auto-rebalance
│   │   │   ├── tutor.py             # SSE streaming AI Teacher chat with mode switching
│   │   │   ├── quizzes.py           # Adaptive drills, full CBT mocks, forensic grading
│   │   │   ├── flashcards.py        # FSRS-5 deck, due queue, auto-generation from mistakes
│   │   │   ├── mistakes.py          # Error Notebook & root-cause analytics
│   │   │   └── analytics.py         # Readiness score, streaks, velocity, ROI matrix
│   │   ├── seeds/
│   │   │   └── tg_ecet_seed.py      # Full TG ECET Diploma blueprint (Maths, Physics, Chem, ECE/CSE/EEE)
│   │   └── tests/                   # Unit + integration tests (pytest + httpx AsyncClient)
├── frontend/
│   ├── public/
│   │   ├── manifest.json            # PWA manifest for mobile & desktop install
│   │   └── sw.js                    # Offline caching service worker
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx           # Root layout, theme provider, Liquid Glass backdrop
│   │   │   ├── page.tsx             # Command Center Dashboard
│   │   │   ├── onboarding/page.tsx  # Exam selector, branch, target date, diagnostic quiz
│   │   │   ├── syllabus/page.tsx    # Weightage Heatmap, Chapter Explorer & ROI Matrix
│   │   │   ├── tutor/page.tsx       # AI Teacher Studio (Socratic, Planner, Recommender, Voice)
│   │   │   ├── practice/page.tsx    # CBT Exam Simulator & Adaptive Micro-Drills
│   │   │   ├── planner/page.tsx     # Dynamic Timeline, Pomodoro Focus Mode & Rebalancer
│   │   │   ├── flashcards/page.tsx  # FSRS-5 Active Recall Deck & 5-Min Commute Sprint
│   │   │   ├── mistakes/page.tsx    # Forensic Error Notebook & Trap Patterns
│   │   │   ├── library/page.tsx     # PDF/PYQ/Notes Upload & Ingestion Pipeline Studio
│   │   │   └── analytics/page.tsx   # Readiness Telemetry, Score Projection & Time Heatmap
│   │   ├── components/
│   │   │   ├── glass/               # Liquid Glass primitives (GlassCard, GlassDock, GlassSheet, GlassPill)
│   │   │   ├── math/                # KaTeX renderer + Mermaid diagram viewer
│   │   │   ├── charts/              # Weightage treemap, Mastery radar, Forgetting curve, ROI scatter
│   │   │   └── cbt/                 # Question palette, countdown timer, split-pane viewer
│   │   ├── lib/                     # API client, SSE stream consumer, offline cache, stores (Zustand)
│   │   └── styles/                  # Liquid Glass CSS tokens, refraction borders, adaptive themes
├── render.yaml                      # One-click Render Blueprint
├── vercel.json                      # Vercel config & API rewrites
├── docker-compose.yml               # Local full-stack dev (Postgres+pgvector, backend, frontend)
└── README.md                        # Setup, env vars, cloud deployment guide
```

---

## 4. COMPLETE FEATURE SPECIFICATION (A TO Z)

### Module A: Universal Exam Intelligence & Weightage Engine
1. **Multi-Exam & Branch Support:** Users can select a pre-seeded exam (default: **TG ECET 2027 — Engineering Diploma**, selectable branch: ECE, CSE, EEE, Mech, Civil) OR create any custom exam by uploading a syllabus PDF or pasting topics.
2. **Empirical PYQ Weightage Analyzer:**
   - Every uploaded PYQ paper is parsed question-by-question and tagged with `subject`, `chapter`, `subtopic`, `year`, `difficulty (1–5)`, `bloom_level (Remember/Understand/Apply/Analyze)`, and `formula_or_concept`.
   - Computes **Historical Weightage %**, **Average Marks per Year**, **Recency Trend** (rising vs. declining topics over last 5 years), and **High-Yield Must-Do Tags** (Pareto 80/20: the ~30% of chapters that yield ~70% of marks).
3. **Interactive Weightage & ROI Matrix:**
   - 2D Quadrant Chart plotting **Exam Weightage (Y-axis)** vs. **Your Current Mastery (X-axis)**:
     - *Quadrant 1 (High Weightage, Low Mastery):* **CRITICAL PRIORITY** — Study Immediately.
     - *Quadrant 2 (High Weightage, High Mastery):* **PROTECT & RETAIN** — Spaced repetition only.
     - *Quadrant 3 (Low Weightage, Low Mastery):* **DEFER / FILLER** — Study only after Q1 is mastered.
     - *Quadrant 4 (Low Weightage, High Mastery):* **LOCKED IN** — Minimal maintenance.

### Module B: Deterministic "Teacher Brain" Mathematical Engines
Implement these four pure, unit-tested Python engines inside `backend/app/engines/`:

1. **Mastery Engine (`mastery_engine.py`):**
   - Tracks per-chapter `accuracy_ewma` (exponentially weighted moving average giving more weight to recent attempts), `speed_ratio` (`target_sec_per_q / user_avg_sec_per_q`, clamped to `[0.5, 1.2]`), and `coverage_ratio` (`unique_subtopics_practiced / total_subtopics`).
   - Computes composite Mastery $M \in [0, 1]$:
     $$M = \text{clamp}\big(0.60 \cdot \text{accuracy\_ewma} + 0.20 \cdot \text{min}(1, \text{speed\_ratio}) + 0.20 \cdot \text{coverage\_ratio},\; 0,\; 1\big)$$

2. **FSRS-5 Spaced Repetition Engine (`fsrs_engine.py`):**
   - Implements full FSRS-5 state tracking (`stability S`, `difficulty D`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state: New/Learning/Review/Relearning`) for both **chapters** and **individual flashcards/mistakes**.
   - Computes real-time **Retrievability (Recall Probability)** $R(t, S) = \left(1 + \frac{19}{81} \cdot \frac{t}{S}\right)^{-0.5}$ so the dashboard shows a live forgetting curve per subject.

3. **Priority & ROI Recommendation Engine (`priority_engine.py`):**
   - For every chapter $c$, computes:
     $$\text{Gap}_c = 1 - M_c$$
     $$\text{Urgency}_c = 1 + (1 - R_c) \cdot 0.8 + \text{TrendBoost}_c$$
     $$\text{PriorityScore}_c = \text{WeightageMarks}_c \times \text{Gap}_c \times \text{Urgency}_c \times \text{PrereqMultiplier}_c$$
     $$\text{ROI}_c = \frac{\text{WeightageMarks}_c \times \text{Gap}_c}{\text{EstimatedHoursToMaster}_c}$$
   - `PrereqMultiplier` ensures foundational chapters (e.g., Differentiation before Integration, or Circuit Theory before Electronic Devices) are boosted if their prerequisite mastery is below `0.60`.
   - Outputs a deterministic ranked list with **human-readable reason tags** (e.g., *"Worth ~15 marks • Mastery 32% • Not revised in 11 days • Prerequisite for 2 chapters"*).

4. **Adaptive Study Planner & Auto-Rebalancer (`planner_engine.py`):**
   - Inputs: `exam_date`, `daily_study_hours` (weekday vs. weekend), `current_energy_level` (`low` / `medium` / `high`), and `PriorityScore` rankings.
   - Generates structured daily study blocks following cognitive science principles:
     - **60% Deep Learning / High-Priority Gaps** (Q1 chapters)
     - **25% Active Practice / Timed PYQ Drills**
     - **15% Spaced Repetition / FSRS Reviews** (protecting Q2 mastery)
   - **One-Click Auto-Rebalance:** If a student misses a day or logs low energy, recalculates the remaining timeline to exam day without piling up guilt-inducing overdue tasks.
   - **Exam Readiness & Projected Score (`predictor_engine.py`):**
     $$\text{ProjectedScore} = \sum_{c} \text{WeightageMarks}_c \times (M_c \cdot R_c)$$
     Displays projected exam score (e.g., `142 / 200`), confidence interval, and exact marks needed to hit the user's target score.

### Module C: 6-Mode Agentic AI Teacher Studio
The AI Teacher uses **SSE streaming** and **structured tool-calling** against the live PostgreSQL engines. The user can switch modes explicitly or let the intent router auto-select:
1. **Socratic Tutor Mode:** Explains concepts step-by-step using hybrid RAG over the student's uploaded textbooks/notes. Uses **guided discovery** (gives a hint or asks a diagnostic micro-question before revealing the final answer). Renders rich math via **KaTeX** and concept diagrams via **Mermaid.js**.
2. **Strategic Guider & Mentor Mode:** Answers *"What should I study right now?"*, *"How do I jump from 110 to 160 in 60 days?"*, or *"Should I skip Chapter X?"* by calling `get_priority_queue`, `get_readiness_projection`, and `get_weakest_subtopics` tools so every recommendation cites exact marks and mastery numbers.
3. **Smart Recommender Mode:** Suggests the exact next micro-action (specific PYQ set, 10-minute formula sprint, or prerequisite refresher) tailored to available time (e.g., *"I only have 20 minutes on the bus"*).
4. **Concept Simplifier & Feynman Mode:** Explains tough topics at 3 selectable depths (*ELI5 Intuition*, *Diploma/Exam Standard*, *Deep First-Principles*) and lets the student "teach it back" while the AI grades their explanation for missing nuances.
5. **Doubt Solver (Image + Text):** Student can snap/upload a photo of a handwritten problem or textbook question; multimodal LLM extracts the problem, solves it step-by-step, identifies the exact syllabus chapter, and offers 2 similar practice variations.
6. **Voice Study Companion (On-The-Go):** Browser-native Web Speech API (Speech-to-Text + Text-to-Speech) toggle for hands-free oral quizzing and revision while commuting.

### Module D: Authentic CBT Exam Simulator & Forensic Mistake Lab
1. **Practice Modes:**
   - **Chapter Micro-Drill** (10–20 adaptive questions targeting weak subtopics).
   - **PYQ Year-Wise Paper** (exact past paper recreation).
   - **Full-Length CBT Mock** (200 questions, 180 mins, authentic section tabs, question status palette: *Not Visited / Not Answered / Answered / Marked for Review*, instant pause/resume synced to cloud).
   - **5-Minute Commute Sprint** (mobile-optimized rapid-fire 8-question drill).
2. **Forensic Post-Test Analysis:**
   - Compares actual time-per-question against the exam's ideal pace (e.g., 54s/Q for ECET) to flag **Time Traps** (questions taking >120s that were still answered wrong).
   - Prompts or auto-classifies every mistake into 5 root causes: `CONCEPT_GAP`, `FORMULA_SLIP`, `CALCULATION_ERROR`, `MISREAD_QUESTION`, `TIME_PRESSURE`.
   - Automatically inserts missed questions into the **Forensic Error Notebook** and generates **FSRS-5 flashcards** so the student never repeats the same mistake twice.

### Module E: Document & PYQ Ingestion Studio
- Drag-and-drop cloud upload for:
  - Official Syllabus PDFs → auto-builds Subject/Chapter/Subtopic hierarchy.
  - Past Exam Question Paper PDFs → auto-extracts MCQs, answer keys, solutions, and updates empirical chapter weightages.
  - Reference Books / Class Notes PDFs or Images → chunks (512 tokens with 64 overlap), embeds into `pgvector`, and links chunks to chapters for citation-backed RAG tutoring.
- Live job progress bar (`queued → extracting → tagging → embedding → ready`) with error recovery and retry.

### Module F: Gamification & Behavioral Retention (Subtle, Non-Gimmicky)
- Daily Study Streak with 1 weekly "Streak Freeze" so one busy day doesn't break motivation.
- Built-in **Pomodoro / Deep Focus Timer** (25/5 or 50/10) tied directly to a daily plan block; completing a timer logs verified study minutes to analytics.
- Weekly AI Teacher Progress Report card summarizing marks gained, mastery delta, and top focus areas for the upcoming week.

---

## 5. COMPLETE POSTGRESQL + PGVECTOR SCHEMA

Implement via SQLAlchemy 2.0 async models and Alembic migrations (`CREATE EXTENSION IF NOT EXISTS vector;`):

| Table | Key Columns & Indexes |
| :--- | :--- |
| `users` | `id (UUID PK)`, `email (UNIQUE)`, `name`, `password_hash`, `role`, `timezone`, `daily_hours_weekday`, `daily_hours_weekend`, `target_exam_id`, `created_at` |
| `exams` | `id (UUID PK)`, `user_id (nullable for global seeds)`, `name`, `code`, `branch`, `total_marks`, `total_questions`, `duration_minutes`, `marks_correct`, `marks_negative`, `exam_date`, `target_score`, `is_public` |
| `subjects` | `id (UUID PK)`, `exam_id (FK)`, `name`, `weightage_marks`, `weightage_pct`, `display_order`, `color_token` |
| `chapters` | `id (UUID PK)`, `subject_id (FK)`, `name`, `weightage_marks`, `pyq_frequency_5yr`, `trend_score`, `estimated_hours`, `prerequisite_ids (UUID[])`, `difficulty_avg`, `is_high_yield` |
| `subtopics` | `id (UUID PK)`, `chapter_id (FK)`, `name`, `key_formulas (JSONB)`, `pyq_count` |
| `pyq_questions` | `id (UUID PK)`, `exam_id`, `chapter_id`, `subtopic_id`, `year`, `question_text`, `options (JSONB)`, `correct_option`, `solution_markdown`, `difficulty`, `bloom_level`, `source_doc_id` |
| `document_sources` | `id (UUID PK)`, `user_id`, `exam_id`, `filename`, `doc_type (syllabus/pyq/notes/textbook)`, `storage_key`, `status`, `progress_pct`, `error_message`, `created_at` |
| `document_chunks` | `id (UUID PK)`, `source_id (FK)`, `chapter_id (nullable FK)`, `page_number`, `content`, `search_tsv (TSVECTOR GIN index)`, `embedding (VECTOR(768) HNSW index)` |
| `user_chapter_mastery` | `id (UUID PK)`, `user_id`, `chapter_id`, `accuracy_ewma`, `avg_time_sec`, `questions_attempted`, `questions_correct`, `mastery_score`, `fsrs_stability`, `fsrs_difficulty`, `last_reviewed_at`, `next_review_at` (UNIQUE `user_id, chapter_id`) |
| `fsrs_cards` | `id (UUID PK)`, `user_id`, `chapter_id`, `front_md`, `back_md`, `card_type (formula/concept/mistake)`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state`, `due_at` |
| `study_plans` | `id (UUID PK)`, `user_id`, `exam_id`, `plan_date`, `energy_level`, `blocks (JSONB: chapter_id, mode, duration_min, reason, completed)`, `created_at` |
| `quiz_attempts` | `id (UUID PK)`, `user_id`, `exam_id`, `mode (drill/pyq/mock/sprint)`, `total_questions`, `score`, `max_score`, `duration_sec`, `started_at`, `completed_at` |
| `attempt_answers` | `id (UUID PK)`, `attempt_id (FK)`, `question_id (FK)`, `selected_option`, `is_correct`, `time_spent_sec`, `mistake_type`, `confidence_level` |
| `mistake_logs` | `id (UUID PK)`, `user_id`, `question_id`, `chapter_id`, `mistake_type`, `ai_diagnosis`, `resolved (BOOL)`, `created_at` |
| `chat_threads` | `id (UUID PK)`, `user_id`, `exam_id`, `chapter_id (nullable)`, `mode`, `title`, `updated_at` |
| `chat_messages` | `id (UUID PK)`, `thread_id (FK)`, `role (user/assistant/tool)`, `content`, `citations (JSONB)`, `tool_calls (JSONB)`, `created_at` |
| `study_sessions` | `id (UUID PK)`, `user_id`, `chapter_id`, `duration_minutes`, `session_type`, `completed_at` |

---

## 6. REST & STREAMING API CONTRACT (`/api/v1`)

Implement clean OpenAPI-documented FastAPI routers with Pydantic v2 validation:
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/magic-link`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- **Exams & Weightage:** `GET /exams`, `POST /exams`, `GET /exams/{id}/tree`, `GET /exams/{id}/weightage-matrix`, `PATCH /exams/{id}/settings`
- **Ingestion:** `POST /ingestion/upload` (multipart PDF/image), `GET /ingestion/jobs`, `GET /ingestion/jobs/{id}`, `POST /ingestion/jobs/{id}/retry`
- **Priority & Planner:** `GET /planner/priorities?exam_id=...`, `GET /planner/today`, `POST /planner/generate`, `POST /planner/rebalance`, `PATCH /planner/blocks/{block_id}/complete`
- **AI Teacher (SSE):** `POST /tutor/threads`, `GET /tutor/threads`, `GET /tutor/threads/{id}/messages`, `POST /tutor/threads/{id}/stream` (SSE streaming text + tool status events + RAG citation cards), `POST /tutor/solve-image`
- **Quizzes & CBT:** `POST /quizzes/start`, `POST /quizzes/{id}/answer`, `POST /quizzes/{id}/submit`, `GET /quizzes/{id}/forensics`
- **Flashcards & Mistakes:** `GET /flashcards/due`, `POST /flashcards/{id}/review` (`rating: 1..4`), `POST /flashcards/generate`, `GET /mistakes`, `PATCH /mistakes/{id}/resolve`
- **Analytics:** `GET /analytics/readiness`, `GET /analytics/forgetting-curves`, `GET /analytics/velocity`, `GET /analytics/weekly-report`

---

## 7. FUTURISTIC DESIGN SYSTEM (APPLE LIQUID GLASS + MOBILE-FIRST PWA)

Design the frontend with a **minimalistic, futuristic, Apple Liquid Glass aesthetic** that feels like a next-generation spatial learning OS across desktop and mobile:
- **Visual Language:** Translucent frosted glass surfaces (`backdrop-filter: blur(24px) saturate(180%)`), specular hairline rim borders (`1px solid rgba(255,255,255,0.18)`), subtle dynamic refraction highlights, soft ambient mesh gradients behind the glass, and smooth physics-based Framer Motion spring transitions.
- **Adaptive Dark & Light Modes:** Deep obsidian-glass dark mode (default for late-night study comfort) and crisp frosted-daylight light mode, both meeting WCAG AA ≥4.5:1 text contrast.
- **Spatial Navigation:** Floating translucent bottom/side Glass Dock on mobile and desktop with instant keyboard shortcuts (`Cmd/Ctrl+K` Command Palette to jump to any chapter, start a 5-min sprint, or ask the AI Teacher).
- **Rich Academic Rendering:** First-class `KaTeX` math equation rendering, interactive `Mermaid` concept diagrams, syntax-highlighted code blocks, and collapsible citation chips showing the exact textbook page or PYQ year used by the AI Teacher.
- **On-The-Go PWA:** Full `manifest.json` + service worker so the student can install Aura Scholar to their Android/iOS home screen and review FSRS flashcards or today's priority plan even with spotty connectivity.

---

## 8. CLOUD DEPLOYMENT, ENV VARS & OBSERVABILITY

Configure the repo so pushing to `main` deploys cleanly to the cloud:
1. **Environment Variables (`.env.example` in both `backend/` and `frontend/`):**
   - Backend: `DATABASE_URL` (pooled Neon URL), `DIRECT_DATABASE_URL` (for Alembic & backups), `LLM_PROVIDER`, `GEMINI_API_KEY`, `OPENAI_API_KEY` (optional fallback), `JWT_SECRET`, `CORS_ORIGINS`, `STORAGE_BACKEND` (`r2`/`s3`/`local`), `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `RESEND_API_KEY`, `EMAIL_FROM`.
   - Frontend: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_NAME`.
2. **Production Hardening:**
   - `backend/start.sh` runs `alembic upgrade head`, optionally runs idempotent seed check, then launches `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`.
   - `/health` endpoint verifies DB connectivity and `pgvector` extension readiness.
   - Structured JSON logging, request correlation IDs, graceful LLM timeout/retry handling (Tenacity exponential backoff), and strict per-user authorization checks on every resource ID.
3. **GitHub Actions Workflows:**
   - `ci.yml`: Runs on every push/PR — Python `ruff` + `pytest`, Frontend `npm run lint` + `tsc --noEmit` + `npm run build`, and Docker build check.
   - `db-backup.yml`: Scheduled cron workflow running `pg_dump` against `DIRECT_DATABASE_URL`, encrypting with GPG (`BACKUP_GPG_PASSPHRASE`), and storing/uploading securely.

---

## 9. PHASED EXECUTION PROTOCOL FOR CODEX

Execute the build strictly in order. After each phase, verify all tests/builds pass and update `.agent/CHANGELOG.md` and `.agent/TASKS.md`:

- **Phase 0 — Repo & Cloud Scaffolding:** Initialize monorepo, `.agent/` docs, `docker-compose.yml`, `render.yaml`, `vercel.json`, `.env.example`, and GitHub Actions CI.
- **Phase 1 — Database, Migrations & TG ECET Seed:** Implement all SQLAlchemy 2.0 models, `pgvector` Alembic migration, and `tg_ecet_seed.py` (complete syllabus + realistic chapter weightages + sample PYQs across Maths, Physics, Chemistry, and Core Engineering branches).
- **Phase 2 — Deterministic Teacher Brain Engines:** Implement and unit-test `mastery_engine.py`, `fsrs_engine.py`, `priority_engine.py`, `planner_engine.py`, and `predictor_engine.py` with >90% test coverage.
- **Phase 3 — Auth, Storage & Document/PYQ Ingestion Pipeline:** Implement secure cookie/JWT auth, cloud object storage abstraction, hybrid RAG (`pgvector` + Postgres `tsvector` with Reciprocal Rank Fusion), and multimodal PDF/PYQ ingestion job pipeline.
- **Phase 4 — 6-Mode AI Teacher & SSE Streaming API:** Implement `gateway.py`, `prompts.py`, `tools.py`, and streaming `/tutor` endpoints with live citations and image doubt solving.
- **Phase 5 — CBT Exam Simulator, Forensic Mistake Lab & FSRS Flashcards:** Implement `/quizzes`, `/mistakes`, `/flashcards`, and `/analytics` APIs with full integration tests.
- **Phase 6 — Futuristic Liquid Glass Frontend & PWA:** Build all 10 Next.js pages, Liquid Glass component library, interactive Recharts visualizations (ROI quadrant, forgetting curves, weightage heatmap), KaTeX/Mermaid renderer, CBT simulator UI, Voice mode, and PWA manifest/service worker.
- **Phase 7 — End-to-End Verification & Polish:** Run full backend `pytest`, frontend `tsc` + `lint` + production `next build`, verify zero broken links/dead buttons, audit mobile responsiveness, and write a crystal-clear `README.md` with step-by-step Vercel + Render + Neon deployment instructions.

**Begin now with Phase 0. Think systematically, write clean, modular, strictly typed production code, and never cut corners.**

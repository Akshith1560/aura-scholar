# Changelog
## Phase 0
Initialized web and API projects, migration bootstrap, Docker Compose, cloud configuration, CI and encrypted backup workflow. Added branch selection and downloadable study allocations.
Published on GitHub. Added retry handling for connection resets while Alembic starts and container logs for CI failures.

## Phase 1
Added 19 tables including a persistent ingestion queue, full-text and vector indexes, seven branch trees, adapted questions, and public catalogue reads. Verified migration reversal, upgrade, schema comparison and repeat seed on PostgreSQL 16.

## Phase 2
Added pure mastery, FSRS-5, priority, time planning and projection functions. CI requires at least 91% engine coverage.

## Phase 3 · 2026-12-21
Added Argon2 accounts, access cookies, rotating server sessions, email OTPs, private object storage, queue workers, text and multimodal parsing, owner-scoped lexical and vector retrieval and private question suggestions. Migrations 003 and 004 are required. See ANTIGRAVITY_HANDOFF.md for environment, limitations and verification.

## 2026-12-21 · Study studio
Added the streaming tutor API in 259d8d8 and the demo and private studio in f65d530. Fixed Playwright interception in f449280. Added blank question feedback, request status and a voice privacy notice. See ANTIGRAVITY_HANDOFF.md for verification and remaining work.

## 2026-12-27 · Exam library
Added /exams with 14 practice tracks, mental arithmetic, question-level methods, local JSON packs and a searchable paper index. See EXAM_LIBRARY.md for extraction, verification and coverage limits.

## 2026-12-27 · Exam paper coverage

Expanded the archive to all 14 tracks, added paper filters, NEET examples, GATE key variants and an authenticated pasted-question tutor. See EXAM_LIBRARY.md for sources and current limits.

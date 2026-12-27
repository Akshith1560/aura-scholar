# Frontend bootstrap
Migrated to pnpm and Vitest. Added environment validation, connected syllabus browsing, Codespaces setup, Playwright with Axe and the Lighthouse workflow.

## Phase 0 verification
CI and Lighthouse passed on 004b844. Inspect the CI screenshot artifacts for mobile label clipping as well as checking document width.

## Phase 1
Added light, dark and high contrast palettes, pre-paint preference restoration, adjustable header tint, safe-area spacing and a mobile branch label regression check. Refraction and WebGL are separate subsequent phases.

## Rendering checks
Render the built-in syllabus on the first pass, use Zod Mini for browser validation, and log timing metrics in Lighthouse CI. The no-JavaScript browser test exercises the initial ECE syllabus.

## Catalogue loading
Separated the planner from its server entry point and moved live validation into a lazy chunk. Added tests for branch resolution and malformed API data.

## Phase 2
Added the shared SVG definitions, adaptive glass surface and grouped controls. Tests cover contrast, viewport and motion changes as well as a simulated desktop lens. The capability check is a heuristic and does not benchmark GPU throughput.

## Phase 3 · 2026-12-21
Interactive branch distribution ring in src/components/spatial. The flat chart remains the default. Opting in dynamically loads the Three.js bundle. Test reduced motion and context loss in addition to the desktop chart. See the handoff for live-device checks.

## 2026-12-21 · Study studio
Added the streaming tutor API in 259d8d8 and the demo and private studio in f65d530. Fixed Playwright interception in f449280. Added blank question feedback, request status and a voice privacy notice. See ANTIGRAVITY_HANDOFF.md for verification and remaining work.

## 2026-12-27 · Exam library
Added /exams with 14 practice tracks, mental arithmetic, question-level methods, local JSON packs and a searchable paper index. See EXAM_LIBRARY.md for extraction, verification and coverage limits.

## 2026-12-27 · Exam paper coverage

Expanded the archive to all 14 tracks, added paper filters, NEET examples, GATE key variants and an authenticated pasted-question tutor. See EXAM_LIBRARY.md for sources and current limits.

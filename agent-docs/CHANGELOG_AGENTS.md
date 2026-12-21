# Frontend bootstrap
Migrated to pnpm and Vitest. Added environment validation, connected syllabus browsing, Codespaces setup, Playwright with Axe and the Lighthouse workflow.

## Phase 0 verification
CI and Lighthouse passed on 004b844. Inspect the CI screenshot artifacts for mobile label clipping as well as checking document width.

## Phase 1
Added light, dark and high contrast palettes, pre-paint preference restoration, adjustable header tint, safe-area spacing and a mobile branch label regression check. Refraction and WebGL are separate subsequent phases.

## Rendering checks
Render the built-in syllabus on the first pass, use Zod Mini for browser validation, and log timing metrics in Lighthouse CI. The no-JavaScript browser test exercises the initial ECE syllabus.

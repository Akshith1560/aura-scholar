# Architecture
Next.js App Router renders the planner at /. React state holds branch and minutes. No student data leaves the device. FastAPI owns an async SQLAlchemy engine per process. Alembic uses the direct database URL at container startup. GET /health checks the vector extension on the runtime connection.

## Catalogue
Startup upgrades Alembic and runs the seed in one subsequent transaction. Deterministic UUIDs keep chapter references stable on repeat runs. The two public read routes only return ownerless, public exams. Solved examples exclude uploaded documents. Personal study tables have no public routes.

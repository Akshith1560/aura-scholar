# Architecture
Next.js App Router renders the planner at /. React state holds branch and minutes. No student data leaves the device. FastAPI owns an async SQLAlchemy engine per process. Alembic uses the direct database URL at container startup. GET /health checks the vector extension on the runtime connection.

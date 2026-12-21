import asyncio
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from asyncpg import PostgresError
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import create_async_engine

from app.api.v1 import auth, ingestion
from app.api.v1.exams import router
from app.database import database_url


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine = create_async_engine(database_url(), pool_pre_ping=True)
    app.state.engine = engine
    task = asyncio.create_task(ingestion.worker(engine))
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
        await engine.dispose()


app = FastAPI(title="Aura Scholar", lifespan=lifespan)
app.include_router(router)
app.include_router(auth.router)
app.include_router(ingestion.router)
app.state.origins = [
    x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        s.strip() for s in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    try:
        async with asyncio.timeout(5), app.state.engine.connect() as conn:
            version = await conn.scalar(
                text("SELECT extversion FROM pg_extension WHERE extname='vector'")
            )
    except (SQLAlchemyError, OSError, PostgresError):
        raise HTTPException(503, "Database unavailable") from None
    if not version:
        raise HTTPException(503, "pgvector unavailable")
    return {"status": "ok", "pgvector": version}

import asyncio
import os
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from asyncpg import PostgresError
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import create_async_engine

from app.api.v1 import auth, ingestion, quizzes, review, tutor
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
app.include_router(tutor.router)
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


@app.middleware("http")
async def security_headers(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if (
        request.url.path == "/health"
        or request.url.path.startswith("/api/v1/")
        or response.status_code >= 400
    ):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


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


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, exc: RequestValidationError) -> JSONResponse:
    # Do not echo passwords, codes or document bytes in validation responses.
    return JSONResponse(
        status_code=422,
        content={
            "detail": [{"loc": e["loc"], "type": e["type"]} for e in exc.errors()]
        },
    )

app.include_router(quizzes.router)
app.include_router(review.router)

import asyncio
import logging
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Form, HTTPException, Query, UploadFile
from sqlalchemy import delete, or_, select
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from app.ai import ingestion as ingest
from app.ai import papers, rag
from app.api.v1.auth import DB, Account, guard, limit
from app.models import (
    Chapter,
    DocumentChunk,
    Exam,
    Subject,
    Subtopic,
)
from app.models import DocumentSource as Source
from app.models import IngestionJob as Job
from app.storage import transfer

router = APIRouter(
    prefix="/api/v1/ingestion",
    tags=["Private documents"],
    dependencies=[Depends(guard)],
)


def status(job: Job, source: Source) -> dict:
    return {
        "id": job.id,
        "source_id": source.id,
        "exam_id": source.exam_id,
        "filename": source.filename,
        "has_candidates": source.candidates is not None,
        "status": job.status,
        "progress": source.progress_pct,
        "attempts": job.attempts,
        "error": job.error_message,
    }


@router.post("/upload", status_code=202)
async def upload(
    user: Account,
    db: DB,
    file: UploadFile,
    exam_id: Annotated[UUID, Form()],
    doc_type: Annotated[
        Literal["syllabus", "pyq", "notes", "textbook"], Form()
    ] = "notes",
) -> dict:
    limit("upload:" + str(user.id), 6)
    allowed = await db.scalar(
        select(Exam.id).where(
            Exam.id == exam_id,
            or_(
                Exam.user_id == user.id,
                Exam.is_public.is_(True) & Exam.user_id.is_(None),
            ),
        )
    )
    if not allowed:
        raise HTTPException(404, "Unknown exam")
    data = await file.read(ingest.LIMIT + 1)
    if not data or len(data) > ingest.LIMIT:
        raise HTTPException(413, "Send a nonempty file up to 8 MiB")
    if file.content_type not in {
        "application/pdf",
        "text/plain",
        "image/jpeg",
        "image/png",
    }:
        raise HTTPException(415, "PDF, text, PNG or JPEG required")
    key = str(uuid4())
    source = Source(
        id=uuid4(),
        user_id=user.id,
        exam_id=exam_id,
        filename=(file.filename or "document")[:240],
        doc_type=doc_type,
        storage_key=key,
        status="queued",
        progress_pct=0,
    )
    await asyncio.to_thread(transfer, key, data)
    db.add(source)
    await db.flush()
    job = Job(id=uuid4(), source_id=source.id, status="queued", attempts=0)
    db.add(job)
    result = status(job, source)
    await db.commit()
    return result


def owned(uid: UUID):
    return select(Job, Source).join(Source).where(Source.user_id == uid)


@router.get("/jobs")
async def jobs(user: Account, db: DB) -> list[dict]:
    rows = await db.execute(owned(user.id).order_by(Job.created_at.desc()).limit(100))
    return [status(*row) for row in rows]


@router.get("/jobs/{job_id}")
async def job_status(job_id: UUID, user: Account, db: DB) -> dict:
    row = (await db.execute(owned(user.id).where(Job.id == job_id))).one_or_none()
    if not row:
        raise HTTPException(404, "Unknown job")
    return status(*row)


@router.get("/jobs/{job_id}/candidates")
async def candidates(job_id: UUID, user: Account, db: DB) -> dict:
    row = (await db.execute(owned(user.id).where(Job.id == job_id))).one_or_none()
    if not row:
        raise HTTPException(404, "Unknown job")
    job, source = row
    if job.status != "ready" or source.candidates is None:
        raise HTTPException(409, "No extraction available")
    return {"verified": False, "items": source.candidates}


@router.post("/jobs/{job_id}/retry", status_code=202)
async def retry(job_id: UUID, user: Account, db: DB) -> dict:
    row = (
        await db.execute(owned(user.id).where(Job.id == job_id).with_for_update())
    ).one_or_none()
    if not row:
        raise HTTPException(404, "Unknown job")
    job, source = row
    if job.status != "failed":
        raise HTTPException(409, "Only failed jobs can be retried")
    job.status = source.status = "queued"
    job.error_message = source.error_message = None
    source.progress_pct = 0
    job.available_at = datetime.now(UTC)
    result = status(job, source)
    await db.commit()
    return result


@router.get("/search")
async def search(
    user: Account,
    db: DB,
    exam_id: UUID,
    q: Annotated[str, Query(min_length=1, max_length=300)],
) -> list[dict]:
    return await rag.search(db, user.id, exam_id, q)


async def process_one(engine: AsyncEngine) -> bool:
    now = datetime.now(UTC)
    async with AsyncSession(engine, expire_on_commit=False) as db, db.begin():
        row = (
            await db.execute(
                select(Job, Source)
                .join(Source)
                .where(
                    or_(
                        (Job.status == "queued") & (Job.available_at <= now),
                        (Job.status == "processing")
                        & (Job.locked_at < now - timedelta(minutes=10)),
                    )
                )
                .order_by(Job.available_at)
                .limit(1)
                .with_for_update(skip_locked=True)
            )
        ).one_or_none()
        if not row:
            return False
        job, source = row
        job.status = source.status = "processing"
        job.locked_at = now
        job.attempts += 1
        source.progress_pct = 10
        units = []
        if source.doc_type == "pyq" and ingest.enabled():
            tree = (
                select(Subject.name, Chapter.name, Subtopic.name)
                .join(Chapter, Chapter.subject_id == Subject.id)
                .join(Subtopic, Subtopic.chapter_id == Chapter.id)
                .where(Subject.exam_id == source.exam_id)
                .order_by(Subject.display_order, Chapter.display_order, Subtopic.name)
            )
            units = [
                {"subject": s, "chapter": c, "topic": t}
                for s, c, t in await db.execute(tree)
            ]
    extracted = None
    error = None
    chunks = []
    try:
        async with asyncio.timeout(300):
            data = await asyncio.to_thread(transfer, source.storage_key)
            mime, pages = await asyncio.to_thread(ingest.parse, data)
            if not all(pages) and mime != "text/plain" and ingest.enabled():
                pages = await ingest.transcribe(data, mime, len(pages))
            parts = ingest.split(pages)
            if source.doc_type == "pyq" and ingest.enabled():
                extracted = await papers.extract(pages, units)
            vectors = await ingest.embed([s for _, s in parts])
            chunks = [
                DocumentChunk(
                    source_id=source.id, page_number=p, content=s, embedding=v
                )
                for (p, s), v in zip(parts, vectors, strict=True)
            ]
    except Exception as exc:  # noqa: BLE001 - isolate individual parser failures without logging private text
        logging.getLogger(__name__).warning(
            "Document processing failed (%s)", type(exc).__name__
        )
        error = "Unable to index this file. Check its size, format, readable text and provider configuration."
    async with AsyncSession(engine) as db, db.begin():
        row = (
            await db.execute(
                select(Job, Source)
                .join(Source)
                .where(Job.id == job.id, Job.attempts == job.attempts)
                .with_for_update()
            )
        ).one_or_none()
        if not row:
            return True
        job, source = row
        if not error:
            await db.execute(
                delete(DocumentChunk).where(DocumentChunk.source_id == source.id)
            )
            db.add_all(chunks)
            source.candidates = extracted
        job.locked_at = None
        job.status = source.status = "failed" if error else "ready"
        job.error_message = source.error_message = error
        source.progress_pct = 0 if error else 100
    return True


async def worker(engine: AsyncEngine) -> None:
    while True:
        try:
            if await process_one(engine):
                continue
        except Exception:
            logging.getLogger(__name__).exception("Document queue unavailable")
        await asyncio.sleep(2)

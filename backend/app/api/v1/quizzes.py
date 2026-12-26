"""Timed practice. Serialize changes per learner and grade from immutable snapshots."""

from copy import deepcopy
from datetime import UTC, datetime
from math import ceil
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.v1.auth import DB, Account, guard
from app.api.v1.review import public_exam, record_miss, update_mastery
from app.models import (
    AttemptAnswer,
    Chapter,
    ChapterMastery,
    Question,
    QuizAttempt,
    Subject,
    User,
)

router = APIRouter(
    prefix="/api/v1/quizzes", tags=["Practice"], dependencies=[Depends(guard)]
)


class Start(BaseModel):
    exam_id: UUID
    mode: Literal["drill", "sprint", "mock", "paper"] = "drill"
    year: int | None = None
    chapter_id: UUID | None = None


class Action(BaseModel):
    version: int = Field(ge=0)
    action: Literal["save", "pause", "resume", "submit", "sync"]
    choice: int | None = Field(default=None, ge=0)
    marked: bool = False
    target: int | None = Field(default=None, ge=0)


async def lock(db, uid):
    await db.scalar(select(User.id).where(User.id == uid).with_for_update())


def active(uid, exam):
    return select(QuizAttempt).where(
        QuizAttempt.user_id == uid,
        QuizAttempt.exam_id == exam,
        QuizAttempt.completed_at.is_(None),
        QuizAttempt.progress.is_not(None),
    )


def remaining(p, now):
    return max(0, p["left"] - (0 if p["paused"] else max(0, now - p["tick"])))


def view(row, now):
    p = row.progress
    done = row.completed_at is not None
    items = [
        {k: v for k, v in q.items() if done or k not in ("key", "solution")}
        for q in p["items"]
    ]
    return {
        "id": row.id,
        "mode": row.mode,
        "version": p["version"],
        "seconds": ceil(remaining(p, now)),
        "paused": p["paused"],
        "index": p["index"],
        "items": items,
        "score": row.score,
    }


@router.get("")
async def current(exam_id: UUID, user: Account, db: DB):
    row = await db.scalar(active(user.id, exam_id))
    return view(row, datetime.now(UTC).timestamp()) if row else None


@router.post("")
async def start(data: Start, user: Account, db: DB):
    await lock(db, user.id)
    exam = await public_exam(db, data.exam_id)
    row = await db.scalar(active(user.id, exam.id))
    now = datetime.now(UTC)
    if row:
        return view(row, now.timestamp())
    query = (
        select(Question, Subject.name)
        .select_from(Question)
        .join(Chapter, Chapter.id == Question.chapter_id)
        .join(Subject, Subject.id == Chapter.subject_id)
        .outerjoin(
            ChapterMastery,
            (ChapterMastery.chapter_id == Chapter.id)
            & (ChapterMastery.user_id == user.id),
        )
        .where(
            Question.exam_id == exam.id,
            Subject.exam_id == exam.id,
            Question.source_doc_id.is_(None),
            ((Question.kind == "pyq") & Question.source_url.is_not(None))
            | (Question.kind == "practice"),
        )
    )
    if data.chapter_id and data.mode == "drill":
        query = query.where(Chapter.id == data.chapter_id)
    if data.mode == "paper":
        query = query.where(
            Question.kind == "pyq", Question.year == data.year
        ).order_by(Question.source_number)
    elif data.mode == "mock":
        query = query.order_by(Subject.display_order, Question.id)
    else:
        query = query.order_by(
            ChapterMastery.mastery_score.asc().nullsfirst(), Question.id
        )
    count = {"drill": 10, "sprint": 8}.get(data.mode, exam.total_questions)
    rows = (await db.execute(query.limit(count))).all()
    if not rows or (data.mode != "drill" and len(rows) < count):
        raise HTTPException(
            409, "Insufficient verified questions. Choose a short drill."
        )
    if data.mode == "paper" and (
        len({q.source_url.split("#")[0] for q, _ in rows}) != 1
        or [q.source_number for q, _ in rows] != list(range(1, count + 1))
    ):
        raise HTTPException(409, "Incomplete source paper")
    if data.mode == "mock":
        subjects = await db.scalars(select(Subject).where(Subject.exam_id == exam.id))
        if any(
            sum(name == s.name for _, name in rows) != s.weightage_marks
            for s in subjects
        ):
            raise HTTPException(409, "Section quotas unavailable")
    items = [
        {
            "id": str(q.id),
            "chapter": str(q.chapter_id),
            "section": section,
            "kind": q.kind,
            "prompt": q.question_text,
            "options": q.options,
            "key": q.correct_option,
            "solution": q.solution_markdown,
            "choice": None,
            "marked": False,
            "visited": i == 0,
            "time": 0.0,
        }
        for i, (q, section) in enumerate(rows)
    ]
    duration = {"drill": 54 * len(items), "sprint": 300}.get(
        data.mode, exam.duration_minutes * 60
    )
    row = QuizAttempt(
        user_id=user.id,
        exam_id=exam.id,
        mode=data.mode,
        total_questions=len(items),
        max_score=len(items),
        duration_sec=duration,
        started_at=now,
        progress={
            "version": 0,
            "items": items,
            "index": 0,
            "tick": now.timestamp(),
            "left": duration,
            "paused": False,
        },
    )
    db.add(row)
    await db.flush()
    result = view(row, now.timestamp())
    await db.commit()
    return result


async def finish(db, row, p, now):
    row.completed_at = now
    row.score = 0
    outcomes = {}
    for item in p["items"]:
        correct = item["key"] == item["choice"]
        row.score += int(correct)
        item["trap"] = not correct and item["time"] > 120
        db.add(
            AttemptAnswer(
                attempt_id=row.id,
                question_id=UUID(item["id"]),
                selected_option=item["choice"],
                is_correct=correct,
                time_spent_sec=round(item["time"]),
            )
        )
        if not correct:
            await record_miss(db, row.user_id, item, now)
        chapter = UUID(item["chapter"])
        outcomes[chapter] = outcomes.get(chapter, True) and correct
    await db.flush()
    for chapter, correct in outcomes.items():
        await update_mastery(db, row.user_id, chapter, now, correct)


@router.post("/{attempt}")
async def change(attempt: UUID, data: Action, user: Account, db: DB):
    await lock(db, user.id)
    row = await db.scalar(
        select(QuizAttempt).where(
            QuizAttempt.id == attempt,
            QuizAttempt.user_id == user.id,
            QuizAttempt.progress.is_not(None),
        )
    )
    if not row:
        raise HTTPException(404, "Unknown attempt")
    now = datetime.now(UTC)
    tick = now.timestamp()
    if row.completed_at:
        return view(row, tick)
    p = deepcopy(row.progress)
    if data.version != p["version"]:
        raise HTTPException(409, "Session changed. Reload to resume.")
    item = p["items"][p["index"]]
    left = remaining(p, tick)
    item["time"] += p["left"] - left
    p.update(left=left, tick=tick, version=p["version"] + 1)
    if not left or data.action == "submit":
        await finish(db, row, p, now)
        p.update(paused=True)
    elif data.action in ("pause", "resume"):
        p.update(paused=data.action == "pause")
    elif data.action == "save":
        if p["paused"]:
            raise HTTPException(409, "Resume first")
        if data.choice is not None and data.choice >= len(item["options"]):
            raise HTTPException(422, "Unknown option")
        item.update(choice=data.choice, marked=data.marked)
        if data.target is not None:
            if data.target >= len(p["items"]):
                raise HTTPException(422, "Unknown question")
            p["index"] = data.target
            p["items"][data.target]["visited"] = True
    row.progress = p
    result = view(row, tick)
    await db.commit()
    return result

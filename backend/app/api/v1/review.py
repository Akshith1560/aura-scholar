"""Private notebook, scheduling and performance data."""

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fsrs import Rating
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from app.ai.tools import study_tools
from app.api.v1.auth import DB, Account, guard
from app.engines.fsrs_engine import Memory, recall, review
from app.engines.mastery_engine import Attempt, mastery
from app.models import (
    AttemptAnswer,
    Card,
    Chapter,
    ChapterMastery,
    Exam,
    MistakeLog,
    Question,
    QuizAttempt,
    Subject,
    Subtopic,
)

router = APIRouter(prefix="/api/v1", tags=["Review"], dependencies=[Depends(guard)])


async def public_exam(db, exam_id):
    exam = await db.scalar(
        select(Exam).where(
            Exam.id == exam_id, Exam.user_id.is_(None), Exam.is_public.is_(True)
        )
    )
    if not exam:
        raise HTTPException(404, "Unknown exam")
    return exam


async def record_miss(db, uid, item, at):
    qid = UUID(item["id"])
    chapter = UUID(item["chapter"])
    db.add(
        MistakeLog(
            user_id=uid,
            question_id=qid,
            chapter_id=chapter,
            mistake_type="UNCLASSIFIED",
            resolved=False,
        )
    )
    card = await db.scalar(
        select(Card).where(Card.user_id == uid, Card.question_id == qid)
    )
    if card is None:
        db.add(
            Card(
                user_id=uid,
                question_id=qid,
                chapter_id=chapter,
                front_md=item["prompt"],
                back_md=item["options"][item["key"]] + "\n" + item["solution"],
                card_type="mistake",
                stability=0,
                difficulty=0,
                due_at=at,
                elapsed_days=0,
                scheduled_days=0,
                reps=0,
                lapses=0,
                state="New",
            )
        )


async def update_mastery(db, uid, chapter, at, correct):
    topics = set(
        await db.scalars(select(Subtopic.id).where(Subtopic.chapter_id == chapter))
    )
    rows = await db.execute(
        select(AttemptAnswer, Question.subtopic_id)
        .select_from(AttemptAnswer)
        .join(QuizAttempt)
        .join(Question, Question.id == AttemptAnswer.question_id)
        .where(
            QuizAttempt.user_id == uid,
            Question.chapter_id == chapter,
            QuizAttempt.completed_at.is_not(None),
        )
        .order_by(QuizAttempt.completed_at, AttemptAnswer.id)
    )
    history = [Attempt(a.is_correct, max(1, a.time_spent_sec), str(t)) for a, t in rows]
    metrics = mastery(history, {str(t) for t in topics} | {a.topic for a in history})
    row = await db.scalar(
        select(ChapterMastery).where(
            ChapterMastery.user_id == uid, ChapterMastery.chapter_id == chapter
        )
    )
    memory = Memory()
    if row is None:
        row = ChapterMastery(user_id=uid, chapter_id=chapter)
        db.add(row)
    elif row.last_reviewed_at:
        memory = Memory(
            row.state,
            row.step,
            row.fsrs_stability,
            row.fsrs_difficulty,
            row.last_reviewed_at,
            row.next_review_at,
            row.elapsed_days,
            row.scheduled_days,
            row.reps,
            row.lapses,
        )
    result = review(memory, Rating.Good if correct else Rating.Again, at)
    row.accuracy_ewma = metrics.accuracy_ewma
    row.mastery_score = metrics.score
    row.questions_attempted = len(history)
    row.questions_correct = sum(a.correct for a in history)
    row.avg_time_sec = sum(a.seconds for a in history) / len(history)
    row.fsrs_stability, row.fsrs_difficulty = result.stability, result.difficulty
    row.last_reviewed_at, row.next_review_at = at, result.due
    for field in ("state", "step", "elapsed_days", "scheduled_days", "reps", "lapses"):
        setattr(row, field, getattr(result, field))


@router.get("/mistakes")
async def notebook(exam_id: UUID, user: Account, db: DB):
    rows = await db.execute(
        select(MistakeLog, Question)
        .join(Question)
        .where(
            MistakeLog.user_id == user.id,
            Question.exam_id == exam_id,
            MistakeLog.resolved.is_(False),
        )
        .order_by(MistakeLog.created_at.desc())
        .limit(100)
    )
    return [
        {
            "id": m.id,
            "prompt": q.question_text,
            "cause": m.mistake_type,
            "solution": q.solution_markdown,
            "answer": q.options[q.correct_option],
        }
        for m, q in rows
    ]


class Diagnosis(BaseModel):
    cause: Literal[
        "CONCEPT_GAP",
        "FORMULA_SLIP",
        "CALCULATION_ERROR",
        "MISREAD_QUESTION",
        "TIME_PRESSURE",
    ]
    resolved: bool = False


@router.post("/mistakes/{mid}")
async def diagnose(mid: UUID, data: Diagnosis, user: Account, db: DB):
    row = await db.scalar(
        select(MistakeLog)
        .where(MistakeLog.user_id == user.id, MistakeLog.id == mid)
        .with_for_update()
    )
    if not row:
        raise HTTPException(404, "Unknown mistake")
    row.mistake_type, row.resolved = data.cause, data.resolved
    await db.commit()
    return {"saved": True}


@router.get("/flashcards")
async def due(exam_id: UUID, user: Account, db: DB):
    cards = await db.scalars(
        select(Card)
        .join(Chapter)
        .join(Subject)
        .where(
            Card.user_id == user.id,
            Subject.exam_id == exam_id,
            Card.due_at <= datetime.now(UTC),
        )
        .order_by(Card.due_at)
        .limit(100)
    )
    return [
        {"id": c.id, "front": c.front_md, "back": c.back_md, "reps": c.reps}
        for c in cards
    ]


class Grade(BaseModel):
    rating: int = Field(ge=1, le=4)
    reps: int = Field(ge=0)


@router.post("/flashcards/{cid}")
async def rate(cid: UUID, data: Grade, user: Account, db: DB):
    card = await db.scalar(
        select(Card).where(Card.id == cid, Card.user_id == user.id).with_for_update()
    )
    if not card:
        raise HTTPException(404, "Unknown card")
    now = datetime.now(UTC)
    if card.due_at > now or data.reps != card.reps:
        raise HTTPException(409, "Card already scheduled")
    memory = Memory(
        card.state,
        card.step,
        card.stability,
        card.difficulty,
        card.last_review,
        card.due_at,
        card.elapsed_days,
        card.scheduled_days,
        card.reps,
        card.lapses,
    )
    result = review(memory, Rating(data.rating), now)
    for field in (
        "state",
        "step",
        "elapsed_days",
        "scheduled_days",
        "reps",
        "lapses",
        "last_review",
        "difficulty",
        "stability",
    ):
        setattr(card, field, getattr(result, field))
    card.due_at = result.due
    await db.commit()
    return {"due": result.due}


@router.get("/analytics")
async def analytics(exam_id: UUID, user: Account, db: DB):
    exam = await public_exam(db, exam_id)
    tools = await study_tools(db, user.id, exam)
    sessions = await db.scalars(
        select(QuizAttempt)
        .where(
            QuizAttempt.user_id == user.id,
            QuizAttempt.exam_id == exam_id,
            QuizAttempt.completed_at.is_not(None),
        )
        .order_by(QuizAttempt.completed_at.desc())
        .limit(20)
    )
    causes = await db.execute(
        select(MistakeLog.mistake_type, func.count())
        .join(Question)
        .where(
            Question.exam_id == exam_id,
            MistakeLog.user_id == user.id,
            MistakeLog.resolved.is_(False),
        )
        .group_by(MistakeLog.mistake_type)
    )
    rows = await db.execute(
        select(Subject.name, Chapter, ChapterMastery)
        .select_from(ChapterMastery)
        .join(Chapter, Chapter.id == ChapterMastery.chapter_id)
        .join(Subject, Subject.id == Chapter.subject_id)
        .where(Subject.exam_id == exam_id, ChapterMastery.user_id == user.id)
        .order_by(ChapterMastery.mastery_score, Chapter.name)
    )
    measured = []
    now = datetime.now(UTC)
    for subject, chapter, state in rows:
        if not state.last_reviewed_at or state.fsrs_stability <= 0:
            continue
        elapsed = max(0, (now - state.last_reviewed_at).total_seconds() / 86400)
        measured.append(
            {
                "id": chapter.id,
                "unit": subject + " · " + chapter.name,
                "accuracy": state.questions_correct / state.questions_attempted
                if state.questions_attempted
                else 0,
                "attempts": state.questions_attempted,
                "seconds": round(state.avg_time_sec),
                "mastery": state.mastery_score,
                "recall": [
                    recall(elapsed + d, state.fsrs_stability) for d in (0, 1, 7, 30)
                ],
                "weight": chapter.weightage_marks,
            }
        )
    history = []
    traps = 0
    for a in sessions:
        items = (a.progress or {}).get("items", [])
        traps += sum(bool(item.get("trap")) for item in items)
        history.append(
            {
                "id": a.id,
                "at": a.completed_at,
                "score": a.score,
                "total": a.total_questions,
            }
        )
    return {
        "history": history,
        "time_traps": traps,
        "causes": dict(causes.all()),
        "measured": measured,
        "priorities": tools["get_priority_queue"],
        "unassessed": tools["unassessed_units"],
        "projection": tools["get_readiness_projection"],
    }

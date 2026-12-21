from dataclasses import asdict
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.fsrs_engine import recall
from app.engines.predictor_engine import predict
from app.engines.priority_engine import Chapter as Metrics
from app.engines.priority_engine import rank
from app.models import (
    AttemptAnswer,
    Chapter,
    ChapterMastery,
    Exam,
    Question,
    QuizAttempt,
    Subject,
    Subtopic,
)


async def study_tools(db: AsyncSession, uid: UUID, exam: Exam) -> dict:
    rows = (
        await db.execute(
            select(Subject.name, Chapter, ChapterMastery)
            .select_from(Subject)
            .join(Chapter)
            .outerjoin(
                ChapterMastery,
                (ChapterMastery.chapter_id == Chapter.id)
                & (ChapterMastery.user_id == uid),
            )
            .where(Subject.exam_id == exam.id)
            .order_by(Subject.display_order, Chapter.display_order)
        )
    ).all()
    names = {c.id: f"{subject} / {c.name}" for subject, c, _ in rows}
    now = datetime.now(UTC)
    chapters = []
    unseen = set()
    for _, c, m in rows:
        days = (
            max(0, (now - m.last_reviewed_at).days)
            if m and m.last_reviewed_at
            else None
        )
        if not m:
            unseen.add(names[c.id])
        probability = (
            recall(days, m.fsrs_stability)
            if days is not None and m.fsrs_stability > 0
            else 1.0
        )
        chapters.append(
            Metrics(
                names[c.id],
                c.weightage_marks,
                m.mastery_score if m else 0,
                probability,
                c.estimated_hours or 1,
                prerequisites=tuple(names[k] for k in c.prerequisite_ids if k in names),
                days_since_review=days,
            )
        )
    queue = [
        {
            "chapter": p.chapter.name,
            "marks_estimate": p.chapter.marks,
            "mastery": None if p.chapter.name in unseen else p.chapter.mastery,
            "priority": round(p.score, 3),
            "recall": p.chapter.recall
            if p.chapter.days_since_review is not None
            else None,
        }
        for p in rank(chapters)[:6]
    ]
    projection = None
    if chapters and not unseen:
        projection = asdict(
            predict(chapters, exam.target_score or 0, exam.total_questions)
        )
        if exam.target_score is None:
            projection["gap"] = None
    wrong = func.count(AttemptAnswer.id)
    mistakes = await db.execute(
        select(Subtopic.name, wrong)
        .select_from(AttemptAnswer)
        .join(QuizAttempt)
        .join(Question, Question.id == AttemptAnswer.question_id)
        .join(Subtopic)
        .where(
            QuizAttempt.user_id == uid,
            QuizAttempt.exam_id == exam.id,
            Question.exam_id == exam.id,
            AttemptAnswer.is_correct.is_(False),
        )
        .group_by(Subtopic.id)
        .order_by(wrong.desc(), Subtopic.id)
        .limit(5)
    )
    return {
        "get_priority_queue": queue,
        "get_readiness_projection": projection,
        "unassessed_units": len(unseen),
        "get_weakest_subtopics": [{"topic": s, "errors": n} for s, n in mistakes],
    }

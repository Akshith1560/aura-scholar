from collections.abc import AsyncIterator
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Chapter, Exam, Question, Subject, Subtopic

router = APIRouter(prefix="/api/v1/exams", tags=["Public exam catalogue"])


class Summary(BaseModel):
    id: UUID
    name: str
    code: str
    branch: str | None
    syllabus_year: int | None
    source_url: str | None
    total_questions: int
    total_marks: float
    duration_minutes: int
    marks_correct: float
    marks_negative: float


class Sample(BaseModel):
    question_text: str
    options: list[str]
    correct_option: int
    solution_markdown: str
    source_url: str
    source_number: int
    year: int
    formula_or_concept: str


class Unit(BaseModel):
    id: UUID
    name: str
    weightage_marks: float
    weight_basis: str
    topics: list[str] = []
    samples: list[Sample] = []


class Section(BaseModel):
    id: UUID
    name: str
    weightage_marks: float
    weightage_pct: float
    chapters: list[Unit] = []


class Tree(Summary):
    subjects: list[Section] = []


async def session(request: Request) -> AsyncIterator[AsyncSession]:
    async with AsyncSession(request.app.state.engine) as db:
        yield db


def catalogue():
    return select(Exam).where(Exam.user_id.is_(None), Exam.is_public.is_(True))


@router.get("")
async def exams(db: Annotated[AsyncSession, Depends(session)]) -> list[Summary]:
    rows = await db.scalars(catalogue().order_by(Exam.code))
    return [Summary.model_validate(row, from_attributes=True) for row in rows]


@router.get("/{exam_id}/tree")
async def tree(exam_id: UUID, db: Annotated[AsyncSession, Depends(session)]) -> Tree:
    """Official unit names, illustrative allocations and adapted solved examples. Option indexes start at zero."""
    exam = await db.scalar(catalogue().where(Exam.id == exam_id))
    if not exam:
        raise HTTPException(404, "Unknown public exam")
    result = Tree.model_validate(exam, from_attributes=True)
    sections = {}
    units = {}
    rows = await db.execute(
        select(Subject, Chapter, Subtopic)
        .outerjoin(Chapter, Chapter.subject_id == Subject.id)
        .outerjoin(Subtopic, Subtopic.chapter_id == Chapter.id)
        .where(Subject.exam_id == exam_id)
        .order_by(Subject.display_order, Chapter.display_order, Subtopic.name)
    )
    for subject, chapter, topic in rows:
        if subject.id not in sections:
            sections[subject.id] = Section.model_validate(subject, from_attributes=True)
            result.subjects.append(sections[subject.id])
        if chapter is None:
            continue
        if chapter.id not in units:
            units[chapter.id] = Unit.model_validate(chapter, from_attributes=True)
            sections[subject.id].chapters.append(units[chapter.id])
        if topic:
            units[chapter.id].topics.append(topic.name)
    samples = await db.scalars(
        select(Question)
        .where(
            Question.exam_id == exam_id,
            Question.kind == "pyq",
            Question.source_doc_id.is_(None),
            Question.source_url.is_not(None),
            Question.source_number.is_not(None),
        )
        .order_by(Question.source_number)
    )
    for q in samples:
        if q.chapter_id in units:
            units[q.chapter_id].samples.append(
                Sample.model_validate(q, from_attributes=True)
            )
    return result

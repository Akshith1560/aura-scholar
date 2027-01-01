"""Versioned syllabus and adapted questions. Never assign historical statistics here."""

import asyncio
import json
from collections.abc import Iterator
from pathlib import Path
from uuid import NAMESPACE_URL, UUID, uuid5

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncConnection, create_async_engine

from app.database import database_url
from app.models import Base, Chapter, Exam, Question, Subject, Subtopic

ROOT = Path(__file__).parent
DATA = json.loads((ROOT / "syllabus.json").read_text(encoding="utf-8"))
QUESTIONS = json.loads((ROOT / "questions.json").read_text(encoding="utf-8"))
PRACTICE = json.loads((ROOT / "practice.json").read_text(encoding="utf-8"))
COMMON = {"Mathematics": 50, "Physics": 25, "Chemistry": 25}


def key(path: str) -> UUID:
    return uuid5(
        NAMESPACE_URL,
        "https://github.com/Akshith1560/aura-scholar/tg-ecet-2027/" + path,
    )


def blueprint(branch: str) -> Iterator[Base]:
    exam = key(branch)
    yield Exam(
        id=exam,
        code=f"TG-ECET-2027-{branch}",
        name="TG ECET 2027 preparation · Engineering Diploma",
        branch=branch,
        total_marks=200,
        total_questions=200,
        duration_minutes=180,
        marks_correct=1,
        marks_negative=0,
        is_public=True,
        syllabus_year=2026,
        source_url=DATA["syllabi"][branch],
    )
    for order, (name, marks) in enumerate({branch: 100, **COMMON}.items()):
        path = f"{branch}/{name}"
        subject = key(path)
        yield Subject(
            id=subject,
            exam_id=exam,
            name=name if order else branch + " Engineering",
            weightage_marks=marks,
            weightage_pct=marks / 2,
            display_order=order,
            color_token=["violet", "blue", "mint", "orange"][order],
        )
        units = DATA["units"][name]
        for n, unit in enumerate(units, 1):
            prefix = f"{path}/{n}"
            chapter = key(prefix)
            yield Chapter(
                id=chapter,
                subject_id=subject,
                name=unit["name"],
                display_order=n,
                weightage_marks=marks / len(units),
                weight_basis="equal_unit_estimate",
                prerequisite_ids=[],
            )
            for topic in unit["topics"]:
                yield Subtopic(
                    id=key(prefix + "/" + topic),
                    chapter_id=chapter,
                    name=topic,
                    key_formulas=[],
                )
            for section, number, concept, stem, options, answer, solution in PRACTICE:
                if (section, number) != (name, n):
                    continue
                if concept not in unit["topics"]:
                    raise ValueError(concept)
                yield Question(
                    id=key(f"{prefix}/practice/{concept}"),
                    exam_id=exam,
                    chapter_id=chapter,
                    subtopic_id=key(prefix + "/" + concept),
                    kind="practice",
                    source_url=None,
                    source_number=None,
                    year=None,
                    question_text=stem,
                    options=options,
                    correct_option=answer,
                    solution_markdown=solution,
                    difficulty=2,
                    bloom_level="Apply",
                    formula_or_concept=concept,
                )
            for (
                section,
                number,
                q,
                page,
                concept,
                stem,
                options,
                answer,
                solution,
                level,
                bloom,
            ) in QUESTIONS:
                if (section, number) != (name, n):
                    continue
                if concept not in unit["topics"]:
                    raise ValueError(concept)
                # Shared subjects use the same reference paper across all branches.
                paper = "Chemical" if name in COMMON else branch
                yield Question(
                    id=key(f"{prefix}/2025/{q}"),
                    exam_id=exam,
                    chapter_id=chapter,
                    subtopic_id=key(prefix + "/" + concept),
                    kind="pyq",
                    source_url=DATA["papers"][paper] + f"#page={page}",
                    year=2025,
                    question_text=stem,
                    options=options,
                    correct_option=answer,
                    solution_markdown=solution,
                    difficulty=level,
                    bloom_level=bloom,
                    formula_or_concept=concept,
                    source_number=q,
                )


async def seed(conn: AsyncConnection) -> None:
    rows = [row for branch in DATA["syllabi"] for row in blueprint(branch)]
    for model in (Exam, Subject, Chapter, Subtopic, Question):
        batch = [
            {
                c.key: getattr(row, c.key)
                for c in model.__table__.columns
                if c.key in vars(row)
            }
            for row in rows
            if isinstance(row, model)
        ]
        stmt = insert(model).values(batch)
        await conn.execute(
            stmt.on_conflict_do_update(
                index_elements=["id"],
                set_={k: stmt.excluded[k] for k in batch[0] if k != "id"},
            )
        )


async def main() -> None:
    engine = create_async_engine(database_url(direct=True))
    try:
        async with engine.begin() as conn:
            await seed(conn)
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

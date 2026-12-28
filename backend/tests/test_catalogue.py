from math import isclose

from app.models import Chapter, Exam, Question, Subject, Subtopic
from app.seeds.tg_ecet_seed import blueprint


def test_branch_data():
    ids = set()
    for branch, count in {
        "ECE": 8,
        "EEE": 14,
        "EIE": 9,
        "CSE": 10,
        "Civil": 9,
        "Chemical": 10,
        "Mechanical": 11,
    }.items():
        rows = list(blueprint(branch))
        assert [r.id for r in rows] == [r.id for r in blueprint(branch)]
        assert isinstance(rows[0], Exam) and rows[0].syllabus_year == 2026
        for r in rows:
            assert r.id not in ids
            ids.add(r.id)
        subjects = [r for r in rows if isinstance(r, Subject)]
        assert [s.weightage_marks for s in subjects] == [100, 50, 25, 25]
        for s, n in zip(subjects, [count, 8, 12, 12], strict=True):
            chapters = [
                r for r in rows if isinstance(r, Chapter) and r.subject_id == s.id
            ]
            assert len(chapters) == n
            assert isclose(sum(c.weightage_marks for c in chapters), s.weightage_marks)
            assert all(c.pyq_frequency_5yr is None for c in chapters)
        questions = [r for r in rows if isinstance(r, Question)]
        assert len(questions) == 11
        assert sum(q.kind == "pyq" for q in questions) == 4
        assert len({q.id for q in questions}) == 11
        for q in questions:
            if q.kind == "pyq":
                assert q.year == 2025 and q.source_number and "#page=" in q.source_url
            else:
                assert q.kind == "practice" and q.year is None and q.source_url is None
            assert len(set(q.options)) == 4
            assert 0 <= q.correct_option < len(q.options) == 4
            assert any(
                isinstance(t, Subtopic)
                and t.id == q.subtopic_id
                and t.chapter_id == q.chapter_id
                for t in rows
            )

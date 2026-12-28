from scripts import index_pacific
from scripts.index_olympiads import india, otago


def test_olympiad_pairing():
    row = """<tr><td>INBO 2025</td>
    <a href="https://olympiads.hbcse.tifr.res.in/INBO2025.pdf">QP (Hindi)</a>
    <a href="https://olympiads.hbcse.tifr.res.in/INBO2025-S.pdf">Model Solutions</a>
    <a href="https://olympiads.hbcse.tifr.res.in/INBO2025-B.pdf">Answer Booklet</a></tr>"""
    assert len(list(india(row))) == 1
    assert not list(india(row.replace("2025-S", "2024-S")))


def test_otago_excludes_samples_and_inaccessible_solutions(monkeypatch):
    page = """<a href='previous/questions/Questions2023.pdf'>Questions</a>
    <a href='previous/solutions/Solutions2023.pdf'>Solutions</a>
    <a href='previous/questions/SampleQuestions2023.pdf'>Sample</a>"""
    rows = list(otago(page))
    assert len(rows) == 1 and "8(b)" in rows[0]["notice"]
    monkeypatch.setattr(index_pacific, "pdf", lambda url: "questions" in url)
    assert not list(index_pacific.verified(rows))

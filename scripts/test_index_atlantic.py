from scripts.index_atlantic import aapt, egmo


def test_aapt_does_not_borrow_answers_from_next_row():
    rows = list(
        aapt("""<h4>2025</h4>
    <li><a href="/physicsteam/paper.pdf">USAPhO</a></li>
    <li><a href="/physicsteam/fma.pdf">Fnet=ma exam</a> &amp;
    <a href="/Common/upload/answers.pdf">Solutions</a></li>""")
    )
    assert len(rows) == 1
    assert rows[0]["title"] == "F=ma exam"
    assert rows[0]["key"].endswith("/answers.pdf")


def test_egmo_groups_by_edition_and_day(tmp_path):
    path = tmp_path / "egmo10"
    path.write_text("""<title>EGMO 2021 organised by Georgia</title>
    <a href="https://www.egmo.org/egmos/egmo10/paper-day1-English.pdf">English</a>
    <a href="https://www.egmo.org/egmos/egmo10/paper-day2-French.pdf">French</a>
    <a href="https://www.egmo.org/egmos/egmo11/paper-day1-Spanish.pdf">Spanish</a>""")
    rows = list(egmo(path))
    assert len(rows) == 1
    assert not rows[0]["translations"]
    assert "solutionUrl" not in rows[0]

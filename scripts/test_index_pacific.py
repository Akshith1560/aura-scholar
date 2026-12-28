from scripts import index_pacific as index


def test_shared_key_is_scoped_to_subject_and_category():
    page = """<table><th colspan="2">Undergraduate</th>
    <a href="/ja/2024_ga_phy.pdf">Physics</a>
    <a href="/ja/2024_ga_che.pdf">Chemistry</a>
    <a href="/ja/2024_ga_phy_che_ans.pdf">Answers</a>
    <a href="/ja/2024_ga_bio.pdf">Biology</a>
    <a href="/ja/2024_ko_phy.pdf">Other physics</a></table>"""
    a, b, c, d = index.mext(page)
    assert a["key"] == b["key"]
    assert "key" not in c and "key" not in d


def test_skip_reports_and_inaccessible_links(monkeypatch):
    page = """<a href="sites/default/files/test.pdf">2023 Chemistry Exam</a>
    <a href="/sites/default/files/report.pdf">2023 Chemistry exam report</a>"""
    rows = list(index.victoria(page, "chemistry"))
    assert len(rows) == 1
    assert rows[0]["url"] == "https://www.vcaa.vic.edu.au/sites/default/files/test.pdf"
    monkeypatch.setattr(index, "pdf", lambda url: False)
    assert not list(index.verified(rows))

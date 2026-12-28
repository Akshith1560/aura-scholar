from scripts.index_regional import brazil, south_africa, turkey


def test_turkey_keeps_subject_and_stage_separate():
    page = """<h4><strong>Fizik Dalı</strong></h4>
    <h4><strong>Birinci Aşama Sınav Soruları ve Cevapları</strong></h4>
    <a href="http://bilimolimpiyatlari.tubitak.gov.tr/files/p.pdf">2025</a>
    <h4><strong>İkinci Aşama Sınav Çözümleri</strong></h4>
    <a href="https://bilimolimpiyatlari.tubitak.gov.tr/files/s.pdf">2025</a>"""
    (row,) = turkey(page)
    assert row["url"].startswith("https://")
    assert "solutionUrl" not in row
    (matched,) = turkey(page.replace("İkinci", "Birinci"))
    assert matched["solutionUrl"].endswith("/s.pdf")


def test_brazil_excludes_keys():
    rows = list(
        brazil("""
    <a href="https://www.obm.org.br/content/uploads/obm2022_nivel2.pdf">Paper</a>
    <a href="https://www.obm.org.br/content/uploads/gabarito_obm2022_nivel2.pdf">Key</a>""")
    )
    assert len(rows) == 1 and rows[0]["year"] == 2022


def test_samf_never_pairs_different_divisions():
    page = """<tr><strong>2026</strong>
    <a href="/content/files/QuestionPapers/Simba_English.pdf">Paper</a>
    <a href="/content/files/QuestionPapers/Balang_Answers.pdf">Key</a></tr>"""
    assert not list(south_africa(page))

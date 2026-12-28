from scripts.index_nsc import papers


def section(*labels):
    links = "".join(
        f'<a id="ctlTitle_{i}" href="/LinkClick.aspx?fileticket={i}&amp;mid=7">{label}</a>'
        for i, label in enumerate(labels)
    )
    return f'<h2><span class="eds_containerTitle">Mathematics</span></h2>{links}'


def test_bilingual_memo_and_blank_book():
    page = section(
        "Paper 1 (English)",
        "Paper 1 (Afrikaans)",
        "Memo 1 (Afrikaans &amp; English)",
        "Paper 1 Answer Book (English)",
    )
    (row,) = papers(page, 2024)
    other = row["translations"][0]
    assert row["memo"] == other["memo"]
    assert row["url"] != other["url"]
    assert row["book"].endswith("fileticket=3&mid=7")
    assert "book" not in other


def test_memo_never_crosses_subject_or_paper():
    page = section(
        "Paper 1 (English)", "Paper 1 (Afrikaans)", "Memo 2 (English and Afrikaans)"
    )
    page += section("Memo 1 (English and Afrikaans)").replace(
        "Mathematics", "Economics"
    )
    assert list(papers(page, 2024)) == []


def test_ambiguous_paper_and_insert_are_excluded():
    page = section(
        "Paper 1 (English)",
        "Paper 1 (Afrikaans)",
        "Memo 1 (English and Afrikaans)",
        "Paper 1 Addendum (English)",
    )
    assert list(papers(page, 2024))
    assert not list(papers(page.replace("fileticket=3", "fileticket=0"), 2024))

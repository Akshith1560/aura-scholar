"""Group South African DBE November papers by subject, number and language."""

import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin

ROOT = "https://www.education.gov.za/"
SOURCES = {
    2024: ROOT + "2024NSCNovemberpastpapers.aspx",
    2023: ROOT
    + "Curriculum/NationalSeniorCertificate(NSC)Examinations/2023NSCNovemberpastpapers.aspx",
    2017: ROOT + "Home/2017NSCNovemberpastpapers.aspx",
}
SUBJECTS = {
    "Mathematics",
    "Physical Sciences",
    "Technical Sciences",
    "Technical Mathematics",
    "Life Sciences",
    "Economics",
    "Geography",
    "Accounting",
    "Mathematical Literacy",
}


def papers(text, year):
    sections = re.findall(
        r'class="eds_containerTitle">([^<]+)</span>(.*?)(?=<h2>|$)', text, re.DOTALL
    )
    for subject, section in sections:
        subject = subject.strip()
        if subject not in SUBJECTS:
            continue
        links = {}
        for path, label in re.findall(
            r'ctlTitle_\d+" href="(/LinkClick.aspx\?fileticket=[^"]+)">([^<]+)</a>',
            section,
        ):
            match = re.fullmatch(
                r"(Memo|Paper) ([12])(?: (Answer ?[Bb]ook|Addendum))? \((English|Afrikaans)(?: (?:and|&) (English|Afrikaans))?\)",
                html.unescape(label).strip(),
            )
            if not match:
                continue
            kind, number, extra, language, other = match.groups()
            if extra:
                kind = "insert" if extra == "Addendum" else "book"
            for lang in {language, other} - {None}:
                links.setdefault((number, lang, kind), set()).add(
                    urljoin(ROOT, html.unescape(path))
                )
        for n in ("1", "2"):
            variants = []
            for lang in ("English", "Afrikaans"):
                variant = {"language": lang}
                for kind, field in [
                    ("Paper", "url"),
                    ("Memo", "memo"),
                    ("book", "book"),
                    ("insert", "insert"),
                ]:
                    urls = links.get((n, lang, kind), set())
                    if len(urls) == 1:
                        variant[field] = next(iter(urls))
                if (
                    "url" in variant
                    and "memo" in variant
                    and len(set(variant.values())) == len(variant)
                ):
                    variants.append(variant)
            if len(variants) == 2:
                yield {
                    "exam": "nsc",
                    "publisher": "Department of Basic Education",
                    "year": year,
                    "title": f"{subject} · November · Paper {n}",
                    "sourceUrl": SOURCES[year],
                    "material": "Official paper",
                    "translations": variants[1:],
                    **{k: v for k, v in variants[0].items() if k != "language"},
                }


def documents(row):
    return {
        v[k]
        for v in [row, *row["translations"]]
        for k in ("url", "memo", "book", "insert")
        if k in v
    }


if __name__ == "__main__":
    root = Path(sys.argv[1])
    rows = [
        p for year in SOURCES for p in papers((root / f"nsc-{year}").read_text(), year)
    ]
    if "--verify" in sys.argv:
        from index_pacific import pdf

        good = {
            url for url in set().union(*(documents(row) for row in rows)) if pdf(url)
        }
        rows = [row for row in rows if documents(row) <= good]
    print(json.dumps(rows, indent=2, ensure_ascii=False))

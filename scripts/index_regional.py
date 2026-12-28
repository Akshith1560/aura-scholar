"""Collect official competition papers from saved TÜBİTAK, OBM and SAMF listings."""

import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import urljoin

TR = "https://bilimolimpiyatlari.tubitak.gov.tr/tr/gecmis-sinav-sorulari"
BR = "https://www.obm.org.br/como-se-preparar/provas-e-gabaritos/"
ZA = "https://www.samf.ac.za/en/kangaroo-questions-and-answers"
SUBJECTS = {
    "Biyoloji": "Biology",
    "Fizik": "Physics",
    "Bilgisayar": "Computing",
    "Ortaokul Bilgisayar": "Middle school computing",
    "Kimya": "Chemistry",
    "Ortaokul Matematik": "Middle school mathematics",
    "Matematik": "Mathematics",
    "Astronomi ve Astrofizik": "Astronomy and astrophysics",
    "Coğrafya": "Geography",
}


def turkey(text):
    subject = None
    groups = defaultdict(set)
    for title, block in re.findall(
        r"<h4><strong>(.*?)</strong></h4>(.*?)(?=<h4>|$)", text, re.DOTALL
    ):
        if title.endswith(" Dalı"):
            subject = title.removesuffix(" Dalı")
            continue
        if subject not in SUBJECTS or not title.startswith(
            ("Birinci Aşama", "İkinci Aşama")
        ):
            continue
        stage = 1 if title.startswith("Birinci") else 2
        kind = "solutionUrl" if "Çözümleri" in title else "url"
        for path, year in re.findall(
            r'href="https?://bilimolimpiyatlari.tubitak.gov.tr(/files/\w+\.pdf)">(20\d\d)</a>',
            block,
        ):
            groups[subject, stage, int(year), kind].add(urljoin(TR, path))
    for (subject, stage, year, kind), urls in groups.items():
        if kind != "url" or len(urls) != 1:
            continue
        row = {
            "exam": "tubitak",
            "year": year,
            "title": f"{SUBJECTS[subject]} · {subject} · Stage {stage}",
            "publisher": "TÜBİTAK",
            "sourceUrl": TR,
            "url": next(iter(urls)),
        }
        solutions = groups.get((subject, stage, year, "solutionUrl"), set())
        if len(solutions) == 1 and solutions != urls:
            row["solutionUrl"] = next(iter(solutions))
        yield row


def brazil(text):
    for url in re.findall(
        r'href="(https://www.obm.org.br/content/uploads/[^"]+\.pdf)"',
        text,
        re.IGNORECASE,
    ):
        name = url.split("/")[-1].lower()
        year = re.search(r"202[0-6]", name)
        level = re.search(r"(?:nivel|n)[_-]?([123u])", name)
        if (
            not year
            or not level
            or not re.match("(prova|obm|nivel)", name)
            or re.search("gabarito|solu|resp", name)
        ):
            continue
        code = level[1]
        title = (
            "University · Nível Universitário"
            if code == "u"
            else "Level " + code + " · Nível " + code
        )
        if "dia_1" in name:
            title += " · Day 1"
        yield {
            "exam": "obm",
            "year": int(year[0]),
            "title": title,
            "publisher": "OBM",
            "sourceUrl": BR,
            "url": url,
        }


def south_africa(text):
    year = None
    papers = {}
    for block in re.findall("<tr.*?</tr>", text, re.DOTALL):
        match = re.search(r"<strong>(202[456])</strong>", block)
        if match:
            year = int(match[1])
        if year is None:
            continue
        links = re.findall(r'href="(/content/files/QuestionPapers/[^"]+\.pdf)"', block)
        for paper, answer in zip(links[::2], links[1::2]):
            name, variant = Path(paper).stem.split("_", 1)
            if not Path(answer).stem.startswith(
                (name + "_Solutions", name + "_Answers")
            ):
                continue
            ident = (year, name)
            row = papers.setdefault(
                ident,
                {
                    "exam": "samf",
                    "year": year,
                    "title": name,
                    "publisher": "SAMF",
                    "sourceUrl": ZA,
                    "translations": [],
                },
            )
            if variant.startswith("Question_Paper") or variant == "English":
                row["url"] = urljoin(ZA, paper)
                row["key" if "_Answers" in answer else "solutionUrl"] = urljoin(
                    ZA, answer
                )
            else:
                language = "Afrikaans" if variant == "Afrikaansa" else variant
                row["translations"].append(
                    {"language": language, "url": urljoin(ZA, paper)}
                )
    for row in papers.values():
        if "url" in row:
            if not row["translations"]:
                del row["translations"]
            yield row


if __name__ == "__main__":
    root = Path(sys.argv[1])
    rows = [
        *turkey((root / "south-tr").read_text()),
        *brazil((root / "south-br2").read_text()),
        *south_africa((root / "za-kangaroo-questions-and-answers").read_text()),
    ]
    if "--verify" in sys.argv[2:]:
        from index_pacific import pdf, verified

        rows = list(verified(rows))
        for row in rows:
            if "translations" in row:
                available = [t for t in row.pop("translations") if pdf(t["url"])]
                if available:
                    row["translations"] = available
    for row in rows:
        row["material"] = "Official paper"
    print(
        json.dumps(
            sorted(rows, key=lambda r: (-r["year"], r["title"])),
            ensure_ascii=False,
            indent=2,
        )
    )

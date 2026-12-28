"""Read saved HBCSE and Otago listings and match published solutions."""

import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin

INDIA = "https://olympiads.hbcse.tifr.res.in/how-to-prepare/past-papers/"
NZ = "https://www.maths.otago.ac.nz/jmc/previous/"
SUBJECTS = {
    "INAO": "Astronomy",
    "INBO": "Biology",
    "INChO": "Chemistry",
    "INJSO": "Junior Science",
    "INPhO": "Physics",
}


def clean(s):
    return " ".join(html.unescape(re.sub("<[^>]+>", " ", s)).split())


def india(text):
    for block in re.findall("<tr.*?</tr>", text, re.DOTALL):
        m = re.match(r"(INAO|INBO|INChO|INJSO|INPhO)\s*(20\d\d)\b", clean(block))
        if not m:
            continue
        code, year = m.groups()
        pairs = [
            (url, clean(label))
            for url, label in re.findall(
                r'href="(https://olympiads.hbcse.tifr.res.in/[^"]+\.pdf)"[^>]*>(.*?)</a>',
                block,
                re.DOTALL,
            )
        ]
        solutions = {url for url, label in pairs if label == "Model Solutions"}
        if len(solutions) != 1:
            continue
        solution = next(iter(solutions))
        for url, label in pairs:
            if (
                label not in ("QP (English)", "QP (Hindi)", "Question Paper")
                or url == solution
            ):
                continue
            if any(
                year not in u.split("/")[-1]
                or code.lower() not in u.split("/")[-1].lower()
                for u in (url, solution)
            ):
                continue
            field = "key" if "answerkey" in solution.lower() else "solutionUrl"
            yield {
                "exam": "ino",
                "year": int(year),
                "title": f"{code} · {SUBJECTS[code]} · {label}",
                "publisher": "HBCSE",
                "sourceUrl": INDIA,
                "url": url,
                field: solution,
            }


def otago(text):
    paths = set(re.findall(r"href='(previous/[^']+\.pdf)'", text))
    for path in sorted(paths):
        m = re.fullmatch(
            r"previous/questions/(?:2026/)?(?:Year(\d+))?(PartOne)?Questions(20\d\d)\.pdf",
            path,
        )
        solution = path.replace("questions", "solutions").replace(
            "Questions", "Solutions"
        )
        if not m or solution not in paths:
            continue
        grade, first, year = m.groups()
        title = "Part one" if first else "Part two"
        if grade:
            title += " · Year " + grade
        row = {
            "exam": "otago",
            "year": int(year),
            "title": title,
            "publisher": "University of Otago",
            "sourceUrl": NZ,
            "url": urljoin(NZ, "../" + path),
            "solutionUrl": urljoin(NZ, "../" + solution),
        }
        if year == "2023":
            row["notice"] = (
                "Otago reports an error in the published solution to question 8(b)."
            )
        if year == "2007":
            row["notice"] = "Otago has removed some content from these files."
        yield row


if __name__ == "__main__":
    root = Path(sys.argv[1])
    rows = [*india((root / "hbc2").read_text()), *otago((root / "otago").read_text())]
    if "--verify" in sys.argv[2:]:
        from index_pacific import verified

        rows = list(verified(rows))
    for row in rows:
        row["material"] = "Official paper"
    print(
        json.dumps(
            sorted(rows, key=lambda r: (-r["year"], r["title"])),
            ensure_ascii=False,
            indent=2,
        )
    )

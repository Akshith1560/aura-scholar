"""Extract MEXT and Victorian VCE paper metadata from saved official pages."""

import html
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

JP = "https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/examination.html"
AU = "https://www.vcaa.vic.edu.au/assessment/vce/examination-specifications-past-examinations-and-examination-reports/"
SUBJECTS = [
    "biology",
    "chemistry",
    "english",
    "mathematical-methods",
    "physics",
    "specialist-mathematics",
]


def links(text):
    for url, label in re.findall(
        r'href="([^"]+\.pdf)"[^>]*>([^<]+)', text, re.IGNORECASE
    ):
        yield html.unescape(url), " ".join(html.unescape(label).split())


def mext(text):
    for table in re.findall(r"<table[^>]*>(.*?)</table>", text, re.DOTALL):
        header = re.search(r"<th [^>]*>([^<]+)", table)
        if not header:
            continue
        keys = {}
        papers = {}
        for path, label in links(table):
            if not path.startswith("/ja/"):
                continue
            parts = Path(path).stem.split("_")
            if len(parts) < 3 or not parts[0].isdigit():
                continue
            year, category, *subjects = parts
            if subjects[-1] == "ans":
                for subject in subjects[:-1]:
                    keys.setdefault((year, category, subject), set()).add(
                        urljoin(JP, path)
                    )
            elif len(subjects) == 1:
                papers[tuple(parts)] = {
                    "exam": "mext",
                    "year": int(year),
                    "title": header[1] + " · " + label,
                    "url": urljoin(JP, path),
                    "publisher": "Study in Japan",
                    "sourceUrl": JP,
                }
        for ident, row in papers.items():
            if len(keys.get(ident, ())) == 1:
                row["key"] = next(iter(keys[ident]))
            yield row


def victoria(text, subject):
    for path, label in links(text):
        title = label.split(" (PDF")[0].strip()
        if not re.match(r"20\d\d\b", title) or not re.search(
            r"\bexam(?:ination)?\b", title, re.IGNORECASE
        ):
            continue
        if re.search(
            "report|sample|solution|answer|data book|specimen|formula|insert|supplement|criteria",
            title,
            re.IGNORECASE,
        ):
            continue
        pdf = "/" + urlsplit(path).path.lstrip("/")
        if not pdf.startswith("/sites/default/files/"):
            continue
        yield {
            "exam": "vce",
            "year": int(title[:4]),
            "title": title,
            "url": urljoin(AU, pdf),
            "publisher": "VCAA",
            "sourceUrl": AU + subject,
        }


def build(root):
    rows = list(mext((root / "ap-jp").read_text()))
    for subject in SUBJECTS:
        rows.extend(victoria((root / ("vce-" + subject)).read_text(), subject))
    unique = {row["url"]: dict(row, material="Official paper") for row in rows}
    return sorted(unique.values(), key=lambda p: (-p["year"], p["title"]))


def pdf(url):
    try:
        with urlopen(
            Request(url, headers={"Range": "bytes=0-99"}), timeout=20
        ) as response:
            return response.read(5) == b"%PDF-"
    except OSError:
        return False


def verified(rows):
    fields = ("url", "key", "solutionUrl")
    urls = sorted({r[field] for r in rows for field in fields if field in r})
    with ThreadPoolExecutor(4) as pool:
        good = {u for u, ok in zip(urls, pool.map(pdf, urls)) if ok}
    for row in rows:
        if all(row[f] in good for f in fields if f in row):
            yield row
        else:
            print("Review", row["url"], file=sys.stderr)


if __name__ == "__main__":
    rows = build(Path(sys.argv[1]))
    if "--verify" in sys.argv[2:]:
        rows = list(verified(rows))
    print(json.dumps(rows, indent=2, ensure_ascii=False))

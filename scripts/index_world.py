"""Build candidate archive entries from saved official HTML. See EXAM_LIBRARY.md."""

import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin

BR = "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/"
UK = "https://www.maths.ox.ac.uk/study-here/undergraduate-study/maths-admissions-test"
CA = "https://cemc.uwaterloo.ca/resources/past-contests"


def clean(text):
    return " ".join(html.unescape(re.sub("<[^>]+>", "", text)).split())


def brazil(path):
    year = int(path.name)
    for title, body in re.findall(
        r'<p class="callout">((?:(?!</p>).)+?)</p>\s*<ul[^>]*>(.*?)</ul>',
        path.read_text(),
        re.S,
    ):
        links = {}
        for url, label in re.findall(
            r'href="(https://download.inep.gov.br/[^"]+\.pdf)"[^>]*>(.*?)</a>',
            body,
            re.S,
        ):
            links.setdefault(clean(label).lower(), []).append(url)
        if len(links.get("prova", [])) != 1 or not clean(title):
            continue
        row = dict(
            exam="enem",
            year=year,
            title=clean(title),
            url=links["prova"][0],
            publisher="Inep",
            sourceUrl=BR + path.name,
        )
        if len(links.get("gabarito", [])) == 1 and path.name in links["gabarito"][0]:
            row["key"] = links["gabarito"][0]
        yield row


def paired(path, source):
    urls = [
        urljoin(source, u)
        for u in re.findall(r'href="([^"]+\.pdf)"', path.read_text())
        if u.startswith("/")
    ]
    for url, solution in zip(urls, urls[1:]):
        if source == UK:
            m = re.search(r"/test(\d{2})(?:_\d+)?\.pdf$", url)
            if not m or not re.search(
                r"/websolutions" + m[1] + r"(?:[_%.-])", solution
            ):
                continue
            row = dict(
                exam="mat",
                year=2000 + int(m[1]),
                title="Mathematics Admissions Test",
                publisher="University of Oxford",
            )
        else:
            m = re.search(r"/(\d{4})BCCContest(\d+_\d+)\.pdf$", url)
            if not m or solution.split("/")[-1] != url.split("/")[-1].replace(
                "Contest", "ContestSolutions"
            ):
                continue
            row = dict(
                exam="bcc",
                year=int(m[1]),
                title="Grades " + m[2].replace("_", "–"),
                publisher="University of Waterloo",
            )
        yield dict(row, url=url, solutionUrl=solution, sourceUrl=source)


def build(root):
    rows = [r for path in sorted((root / "br").glob("[0-9]" * 4)) for r in brazil(path)]
    rows.extend(paired(root / "mat", UK))
    rows.extend(paired(root / "cemc", CA))
    unique = {}
    for row in rows:
        row["material"] = "Official paper"
        unique.setdefault(row["url"], row)
    return sorted(unique.values(), key=lambda r: (-r["year"], r["exam"], r["title"]))


if __name__ == "__main__":
    print(json.dumps(build(Path(sys.argv[1])), ensure_ascii=False, indent=2))

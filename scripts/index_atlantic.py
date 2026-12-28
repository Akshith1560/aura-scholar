"""Build paper metadata from saved AAPT and EGMO official listings."""

import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin

US = "https://www.aapt.org/physicsteam/PT-exams.cfm"
EU = "https://www.egmo.org/egmos/"


def aapt(text):
    for year, section in re.findall(
        r"<h4>(20\d\d)</h4>(.*?)(?=<h4>|$)", text, re.DOTALL
    ):
        for row in re.findall(r"<li[^>]*>(.*?)</li>", section, re.DOTALL):
            links = re.findall(
                r'href="(/(?:physicsteam|Common)/[^"]+\.pdf)"', row, re.IGNORECASE
            )
            if len(links) != 2:
                continue
            label = html.unescape(re.sub("<[^>]*>", "", row)).split("&")[0].strip()
            if not label or "training camp" in label.lower():
                continue
            paper, solution = links
            if not re.search("sol|answer", solution.split("/")[-1], re.IGNORECASE):
                continue
            field = "key" if "answer" in solution.lower() else "solutionUrl"
            yield {
                "exam": "aapt",
                "year": int(year),
                "title": label.replace("Fnet=ma", "F=ma"),
                "publisher": "AAPT",
                "sourceUrl": US,
                "url": urljoin(US, paper),
                field: urljoin(US, solution),
            }


def egmo(path):
    text = path.read_text()
    source = EU + path.name + "/"
    edition = re.search(r"EGMO (20\d\d) (?:in|organised by) ([^<]+)</title>", text)
    if not edition:
        return
    for day in (1, 2):
        languages = {}
        for url, name in re.findall(r'href="([^"]+\.pdf)">([^<]+)</a>', text):
            if url.startswith(source + f"paper-day{day}-"):
                languages[html.unescape(name).strip()] = url
        if "English" not in languages:
            continue
        paper = {
            "exam": "egmo",
            "year": int(edition[1]),
            "title": f"Day {day} · {html.unescape(edition[2])}",
            "publisher": "EGMO",
            "sourceUrl": source,
            "url": languages.pop("English"),
            "translations": [
                {"language": lang, "url": url}
                for lang, url in sorted(languages.items())
            ],
        }
        if 'href="solutions.pdf"' in text:
            paper["solutionUrl"] = source + "solutions.pdf"
        yield paper


if __name__ == "__main__":
    root = Path(sys.argv[1])
    rows = list(aapt((root / "eu-usa").read_text()))
    for path in root.glob("egmo[0-9]*"):
        rows.extend(egmo(path))
    if "--verify" in sys.argv[2:]:
        from index_pacific import verified

        rows = list(verified(rows))
    for row in rows:
        row["material"] = "Official paper"
    print(
        json.dumps(
            sorted(rows, key=lambda r: (-r["year"], r["title"])),
            indent=2,
            ensure_ascii=False,
        )
    )

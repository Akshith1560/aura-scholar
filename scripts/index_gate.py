"""Rebuild GATE page links and answer metadata from local pdftotext -layout files.

Use paper basename with .txt suffix, and key-YEAR-FILENAME.pdf.txt for the key.
Run from repository root with the text directory as the only argument.
"""

from decimal import Decimal
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

ARCHIVE = Path("frontend/src/lib/exams/archive.json")
NUMBER = r"[+-]?\d+(?:\.\d+)?"
RANGE = re.compile(rf"({NUMBER}) to ({NUMBER})")


def pages(text):
    # Prefer the punctuated header to avoid labels in diagrams, e.g. Q1.
    for separator in (r"\.", r"\.?"):
        result = ordered_pages(text, separator)
        if result:
            return result
    return None


def ordered_pages(text, separator):
    found = {}
    for page, body in enumerate(text.split("\f"), 1):
        for match in re.finditer(
            r"(?m)^\s*Q\s*" + separator + r"\s*(\d{1,3})\b(?!\s*[-–—]\s*Q)", body
        ):
            n = int(match[1])
            if n in found and found[n] != page:
                return None
            found[n] = page
    if list(found) == list(range(1, 66)):
        return list(found.values())
    return None


def normalize(kind, value):
    value = " ".join(value.split())
    if value in {"MTA", "MTA*"}:
        return "MTA"
    if kind == "NAT":
        value = re.sub(r"[–−] *(?=\d)", "-", value)
        lower = re.fullmatch(rf"({NUMBER}) or greater than \1", value)
        if lower:
            return "NAT >= " + lower[1]
        spans = []
        for span in value.split(" OR "):
            if re.fullmatch(NUMBER, span):
                span = span + " to " + span
            interval = RANGE.fullmatch(span)
            if not interval or Decimal(interval[1]) > Decimal(interval[2]):
                return None
            if span not in spans:
                spans.append(span)
        value = " OR ".join(spans)
    else:
        value = value.replace(" or ", " OR ")
        if kind == "MSQ":
            value = re.sub(r"\s*[,;]\s*", ";", value)
            pattern = r"[A-D](;[A-D]){0,3}"
        else:
            pattern = "[A-D]"
        if not all(re.fullmatch(pattern, option) for option in value.split(" OR ")):
            return None
    return kind + " " + value


def keys(text):
    found = {}
    for row in text.splitlines():
        match = re.fullmatch(
            r"\s*(\d+)\s+\d+\s+(MCQ|MSQ|NAT)\s+\S+\s+(.+?)\s+[12]\s*", row
        )
        if match:
            number, kind, value = match.groups()
            n = int(number)
            if n in found or not 1 <= n <= 65:
                return None
            found[n] = normalize(kind, value)
    # Never shift entries to fill gaps in a damaged or partially extracted table.
    if list(found) == list(range(1, 66)):
        return list(found.values())
    return None


def main(root):
    records = json.loads(ARCHIVE.read_text())
    for record in records:
        if record["exam"] != "gate":
            continue
        source = root / Path(urlsplit(record["url"]).path).with_suffix(".txt").name
        if not source.exists():
            continue
        record.pop("pages", None)
        record.pop("answers", None)
        mapping = pages(source.read_text())
        if not mapping:
            continue
        record["pages"] = mapping
        if "key" in record:
            name = Path(urlsplit(record["key"]).path).name
            key = root / f"key-{record['year']}-{name}.txt"
            if key.exists() and (answers := keys(key.read_text())):
                record["answers"] = answers
    ARCHIVE.write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))

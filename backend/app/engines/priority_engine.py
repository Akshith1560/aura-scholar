from collections import Counter, deque
from collections.abc import Sequence
from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Chapter:
    name: str
    marks: float
    mastery: float
    recall: float
    hours: float
    trend_boost: float = 0
    prerequisites: tuple[str, ...] = ()
    days_since_review: int | None = None

    def __post_init__(self) -> None:
        if (
            not self.name.strip()
            or not 0 <= self.mastery <= 1
            or not 0 <= self.recall <= 1
            or not isfinite(self.marks)
            or self.marks < 0
            or not 0 < self.hours < float("inf")
            or not 0 <= self.trend_boost < float("inf")
            or (self.days_since_review is not None and self.days_since_review < 0)
        ):
            raise ValueError("Invalid chapter metrics")


@dataclass(frozen=True)
class Priority:
    chapter: Chapter
    score: float
    roi: float
    reasons: tuple[str, ...]


def _assert_acyclic(chapters: Sequence[Chapter]) -> None:
    indegree = {c.name: len(set(c.prerequisites)) for c in chapters}
    dependents: dict[str, list[str]] = {c.name: [] for c in chapters}
    for c in chapters:
        for prereq in set(c.prerequisites):
            dependents[prereq].append(c.name)
    queue = deque(name for name, deg in indegree.items() if deg == 0)
    visited = 0
    while queue:
        current = queue.popleft()
        visited += 1
        for nxt in dependents[current]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)
    if visited != len(chapters):
        raise ValueError("Circular prerequisite dependency detected")


def rank(chapters: Sequence[Chapter]) -> list[Priority]:
    names = {c.name for c in chapters}
    if len(names) != len(chapters) or any(
        c.name in c.prerequisites or not set(c.prerequisites) <= names for c in chapters
    ):
        raise ValueError("Use unique chapter keys and known prerequisites")
    _assert_acyclic(chapters)
    needed = Counter(p for c in chapters for p in set(c.prerequisites))
    result = []
    for c in chapters:
        gap_marks = c.marks * (1 - c.mastery)
        urgency = 1 + 0.8 * (1 - c.recall) + c.trend_boost
        reasons = [
            f"{c.marks:g} marks",
            f"{c.mastery:.0%} mastery",
            f"{c.recall:.0%} recall",
        ]
        if c.days_since_review is not None:
            reasons.append(f"Days since review: {c.days_since_review}")
        if needed[c.name] and c.mastery < 0.6:
            urgency *= 1.25
            reasons.append(f"Prerequisite for {needed[c.name]} upcoming unit(s)")
        result.append(
            Priority(c, gap_marks * urgency, gap_marks / c.hours, tuple(reasons))
        )
    return sorted(result, key=lambda p: (-p.score, -p.roi, p.chapter.name))

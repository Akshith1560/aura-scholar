from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Literal

from app.engines.priority_engine import Priority

Energy = Literal["low", "medium", "high"]


@dataclass(frozen=True)
class Block:
    day: date
    chapter: str
    mode: str
    duration_min: int
    reason: str


def split(minutes: int) -> list[int]:
    """Largest remainder allocation preserves the exact daily budget."""
    shares = [minutes * p for p in (60, 25, 15)]
    parts = [n // 100 for n in shares]
    for i in sorted(range(3), key=lambda i: -(shares[i] % 100))[: minutes - sum(parts)]:
        parts[i] += 1
    return parts


def rebalance(
    start: date,
    exam_date: date,
    rankings: Sequence[Priority],
    weekday_hours: float,
    weekend_hours: float,
    energy: Mapping[date, Energy] | None = None,
    completed: Sequence[Block] = (),
    due_dates: Mapping[str, date] | None = None,
) -> list[Block]:
    """Regenerate only remaining work. Past missed blocks never increase a day's cap."""
    if not all(0 <= h <= 24 for h in (weekday_hours, weekend_hours)):
        raise ValueError("Invalid study hours")
    if not rankings:
        return []
    reviews = sorted(
        rankings, key=lambda p: (p.chapter.recall, -p.chapter.mastery, -p.chapter.marks)
    )
    remaining = {
        p.chapter.name: round(60 * p.chapter.hours) for p in rankings if p.score > 0
    }
    blocks = []
    cursors = {"practice": 0, "learn": 0}
    reviewed = set()
    for offset in range((exam_date - start).days):
        day = start + timedelta(days=offset)
        level = (energy or {}).get(day, "medium")
        if level not in ("low", "medium", "high"):
            raise ValueError("Unknown energy level")
        hours = weekend_hours if day.weekday() > 4 else weekday_hours
        budget = round(60 * hours * (0.6 if level == "low" else 1))
        modes = ("learn", "practice", "review")
        allocation = dict(zip(modes, split(budget), strict=True))
        done = 0
        for block in completed:
            if block.day == day:
                if block.duration_min <= 0:
                    raise ValueError("Invalid completed time")
                if block.mode not in allocation:
                    raise ValueError("Unknown study mode")
                if block.mode == "learn" and block.chapter in remaining:
                    remaining[block.chapter] -= block.duration_min
                    if remaining[block.chapter] <= 0:
                        del remaining[block.chapter]
                if block.mode == "review":
                    reviewed.add(block.chapter)
                done += block.duration_min
                allocation[block.mode] -= block.duration_min
        cap = max(0, budget - done)
        for mode in ("review", "practice", "learn") if level == "low" else modes:
            minutes = min(cap, allocation[mode])
            while minutes > 0:
                length = min(minutes, {"low": 20, "medium": 35, "high": 50}[level])
                if mode == "learn":
                    if not remaining:
                        # No remaining learn work: do not fabricate learn blocks
                        # from a stale item or exceed estimated chapter hours.
                        break
                    name = next(iter(remaining))
                    item = next(p for p in rankings if p.chapter.name == name)
                    length = min(length, max(1, remaining[name]))
                    remaining[name] -= length
                    if remaining[name] <= 0:
                        del remaining[name]
                elif mode == "review":
                    due = due_dates or {}
                    item = min(
                        reviews,
                        key=lambda p: (
                            p.chapter.name in reviewed,
                            due.get(p.chapter.name, date.max) > day,
                            due.get(p.chapter.name, date.max),
                        ),
                    )
                    reviewed.add(item.chapter.name)
                    if len(reviewed) >= len(reviews):
                        reviewed.clear()
                else:
                    item = rankings[cursors[mode] % len(rankings)]
                    cursors[mode] += 1
                blocks.append(
                    Block(
                        day, item.chapter.name, mode, length, " • ".join(item.reasons)
                    )
                )
                minutes -= length
                cap -= length
    return blocks

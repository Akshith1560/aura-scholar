from dataclasses import dataclass
from datetime import UTC, datetime

from fsrs import Card, Rating, Scheduler, State


@dataclass(frozen=True)
class Memory:
    state: str = "New"
    step: int | None = None
    stability: float | None = None
    difficulty: float | None = None
    last_review: datetime | None = None
    due: datetime | None = None
    elapsed_days: int = 0
    scheduled_days: int = 0
    reps: int = 0
    lapses: int = 0


def recall(days: float, stability: float) -> float:
    if not 0 <= days < float("inf") or not 0 < stability < float("inf"):
        raise ValueError("Invalid elapsed time or stability")
    return (1 + 19 / 81 * days / stability) ** -0.5


def review(memory: Memory, rating: Rating, at: datetime) -> Memory:
    """Same transition for a chapter, mistake or card. All timestamps are explicit."""
    if at.utcoffset() is None or (memory.last_review and at < memory.last_review):
        raise ValueError("Review time must be aware and chronological")
    at = at.astimezone(UTC)
    card = Card(card_id=1, due=memory.due or at)
    if memory.state != "New":
        card = Card(
            card_id=1,
            state=State[memory.state],
            step=memory.step,
            stability=memory.stability,
            difficulty=memory.difficulty,
            due=memory.due,
            last_review=memory.last_review,
        )
    result, _ = Scheduler(enable_fuzzing=False).review_card(
        card, Rating(rating), review_datetime=at
    )
    return Memory(
        state=result.state.name,
        step=result.step,
        stability=result.stability,
        difficulty=result.difficulty,
        last_review=at,
        due=result.due,
        elapsed_days=(at - memory.last_review).days if memory.last_review else 0,
        scheduled_days=(result.due - at).days,
        reps=memory.reps + 1,
        lapses=memory.lapses + int(memory.state == "Review" and rating == Rating.Again),
    )

from collections.abc import Sequence
from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Attempt:
    correct: bool
    seconds: float
    topic: str


@dataclass(frozen=True)
class Mastery:
    accuracy_ewma: float
    speed_ratio: float
    coverage_ratio: float
    score: float


def mastery(
    history: Sequence[Attempt],
    topics: set[str],
    target_seconds: float = 54,
    alpha: float = 0.3,
) -> Mastery:
    """Attempts must be in chronological order. An unseen chapter starts at zero."""
    if not topics or not 0 < alpha <= 1 or not 0 < target_seconds < float("inf"):
        raise ValueError("Invalid syllabus, smoothing or time target")
    if not history:
        return Mastery(0, 0, 0, 0)
    accuracy = float(history[0].correct)
    seconds = 0.0
    seen = set()
    for attempt in history:
        if (
            attempt.topic not in topics
            or not isfinite(attempt.seconds)
            or attempt.seconds <= 0
            or not isinstance(attempt.correct, bool)
        ):
            raise ValueError("Invalid attempt")
        accuracy += alpha * (int(attempt.correct) - accuracy)
        seconds += attempt.seconds
        seen.add(attempt.topic)
    speed = max(0.5, min(1.2, target_seconds / (seconds / len(history))))
    coverage = len(seen) / len(topics)
    return Mastery(
        accuracy, speed, coverage, 0.6 * accuracy + 0.2 * min(1, speed) + 0.2 * coverage
    )

from collections.abc import Sequence
from dataclasses import dataclass
from math import fsum, sqrt

from app.engines.priority_engine import Chapter


@dataclass(frozen=True)
class Projection:
    score: float
    maximum: float
    readiness: float
    gap: float
    interval: tuple[float, float]


def predict(chapters: Sequence[Chapter], target: float, questions: int) -> Projection:
    """Approximate 95% Wilson interval assuming equally weighted independent questions."""
    maximum = fsum(c.marks for c in chapters)
    if (
        maximum <= 0
        or not 0 <= target <= maximum
        or questions <= 0
        or len({c.name for c in chapters}) != len(chapters)
    ):
        raise ValueError("Invalid blueprint or target")
    score = fsum(c.marks * c.mastery * c.recall for c in chapters)
    p = min(1.0, max(0.0, score / maximum))
    z = 1.96
    divisor = 1 + z * z / questions
    center = (p + z * z / (2 * questions)) / divisor
    radius = z * sqrt(p * (1 - p) / questions + z * z / (4 * questions**2)) / divisor
    return Projection(
        score,
        maximum,
        p,
        max(0, target - score),
        (max(0, center - radius) * maximum, min(1, center + radius) * maximum),
    )

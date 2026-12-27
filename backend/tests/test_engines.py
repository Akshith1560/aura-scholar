from datetime import UTC, date, datetime, timedelta

import pytest
from fsrs import Rating

from app.engines.fsrs_engine import Memory, recall, review
from app.engines.mastery_engine import Attempt, mastery
from app.engines.planner_engine import rebalance, split
from app.engines.predictor_engine import predict
from app.engines.priority_engine import Chapter, rank

a = Chapter("A", 50, 0.4, 0.5, 1, days_since_review=7)
b = Chapter("B", 50, 0.8, 1, 2, prerequisites=("A",))
day = date(2027, 1, 1)
end = day + timedelta(days=3)


def test_mastery():
    assert mastery([], {"a"}).score == 0
    m = mastery([Attempt(False, 10, "a"), Attempt(True, 10, "a")], {"a", "b"})
    assert (m.accuracy_ewma, m.speed_ratio, m.coverage_ratio) == (0.3, 1.2, 0.5)
    assert m.score == pytest.approx(0.48)
    assert mastery([Attempt(True, 150, "a")], {"a"}).speed_ratio == 0.5
    with pytest.raises(ValueError):
        mastery([], set())
    with pytest.raises(ValueError):
        mastery([Attempt(True, 0, "a")], {"a"})


def test_mastery_is_order_sensitive():
    # EWMA is seeded by the first attempt, so answer order changes the result.
    # Quiz answers must therefore be persisted and replayed in a deterministic
    # position order (see AttemptAnswer.position and update_mastery ordering).
    forward = mastery(
        [Attempt(True, 10, "a"), Attempt(False, 10, "a")], {"a", "b"}
    )
    backward = mastery(
        [Attempt(False, 10, "a"), Attempt(True, 10, "a")], {"a", "b"}
    )
    assert forward.accuracy_ewma != backward.accuracy_ewma
    assert forward.score != backward.score


def test_memory():
    t = datetime(2027, 1, 1, tzinfo=UTC)
    first = review(Memory(), Rating.Good, t)
    assert first == review(Memory(), Rating.Good, t)
    assert first.state == "Learning" and first.due == t + timedelta(minutes=10)
    second = review(first, Rating.Good, first.due)
    assert second.state == "Review" and second.scheduled_days > 0
    lapse = review(second, Rating.Again, second.due)
    assert (lapse.state, lapse.lapses, lapse.reps) == ("Relearning", 1, 3)
    assert lapse.elapsed_days == second.scheduled_days
    assert recall(5, 5) == pytest.approx(0.9)
    assert recall(0, 5) == 1
    with pytest.raises(ValueError):
        review(lapse, Rating.Hard, t)
    with pytest.raises(ValueError):
        recall(1, 0)


def test_ranking():
    top = rank([b, a])[0]
    assert top.score == pytest.approx(30 * 1.4 * 1.25)
    assert top.roi == 30 and "Prerequisite" in top.reasons[-1]
    assert rank([a, b]) == rank([b, a])
    with pytest.raises(ValueError):
        rank([b])
    with pytest.raises(ValueError):
        Chapter("X", 1, 2, 1, 0)


def test_predict():
    p = predict([a, b], 70, 100)
    assert (p.score, p.gap, p.readiness) == (50, 20, 0.5)
    assert p.interval == pytest.approx((40.38, 59.62), abs=0.01)
    with pytest.raises(ValueError):
        predict([], 10, 0)


def test_budgets():
    for n in range(1441):
        assert sum(split(n)) == n
    assert split(120) == [72, 30, 18]
    queue = rank([a, b])
    plan = rebalance(day, end, queue, 2, 1, {day: "high"})
    assert [
        sum(x.duration_min for x in plan if x.day == day + timedelta(days=i))
        for i in range(3)
    ] == [120, 60, 60]
    assert plan[0].duration_min == 50 and plan[0].chapter == "A"
    tomorrow = day + timedelta(days=1)
    revised = rebalance(tomorrow, end, queue, 2, 1, {tomorrow: "low"}, plan[:1])
    assert revised[0].day == tomorrow and revised[0].mode == "review"
    assert sum(x.duration_min for x in revised) == 96
    assert (
        sum(
            x.duration_min for x in rebalance(day, end, queue, 2, 1, completed=plan[:1])
        )
        == 190
    )
    assert not rebalance(end, end, queue, 2, 2)
    assert not rebalance(day, end, [], 2, 2)
    with pytest.raises(ValueError):
        rebalance(day, end, queue, -1, 2)
    with pytest.raises(ValueError):
        rebalance(day, end, queue, 1, 2, {day: "unknown"})


def test_completed_and_due():
    from app.engines.planner_engine import Block

    queue = rank([a, b])
    plan = rebalance(
        day,
        end,
        queue,
        3,
        0,
        completed=[Block(day, "A", "learn", 60, "")],
        due_dates={"B": day},
    )
    assert plan[0].chapter == "B"
    assert plan[-1].mode == "review" and plan[-1].chapter == "B"
    with pytest.raises(ValueError):
        rebalance(day, end, queue, 1, 1, completed=[Block(day, "A", "learn", -1, "")])


def test_learn_blocks_bounded_by_estimated_hours():
    # Learn blocks must never exceed a chapter's remaining estimated hours,
    # summed across all days in the plan.
    slow = Chapter("Slow", 10, 0.1, 0.1, 0.05)  # ~3 estimated minutes
    fast = Chapter("Fast", 10, 0.9, 0.9, 5)
    queue = rank([slow, fast])
    day = date(2027, 1, 1)
    end = day + timedelta(days=5)
    plan = rebalance(day, end, queue, 4, 4)
    slow_learn = sum(
        b.duration_min
        for b in plan
        if b.chapter == "Slow" and b.mode == "learn"
    )
    assert slow_learn <= round(60 * 0.05)


def test_prerequisite_cycle_detection():
    x = Chapter("X", 20, 0.5, 0.5, 1, prerequisites=("Y",))
    y = Chapter("Y", 20, 0.5, 0.5, 1, prerequisites=("X",))
    with pytest.raises(ValueError, match="Circular prerequisite"):
        rank([x, y])

    c1 = Chapter("C1", 10, 0.5, 0.5, 1, prerequisites=("C3",))
    c2 = Chapter("C2", 10, 0.5, 0.5, 1, prerequisites=("C1",))
    c3 = Chapter("C3", 10, 0.5, 0.5, 1, prerequisites=("C2",))
    with pytest.raises(ValueError, match="Circular prerequisite"):
        rank([c1, c2, c3])


def test_rebalance_rejects_unknown_completed_mode():
    from app.engines.planner_engine import Block

    queue = rank([a, b])
    with pytest.raises(ValueError, match="Unknown study mode"):
        rebalance(
            day,
            end,
            queue,
            2,
            1,
            completed=[Block(day, "A", "invalid_mode", 15, "")],
        )


def test_predict_full_mastery_boundary():
    perfect = Chapter("P", 100, 1.0, 1.0, 1)
    proj = predict([perfect], 100, 100)
    assert proj.readiness == 1.0
    assert proj.gap == 0
    assert 0 <= proj.interval[0] <= proj.interval[1] <= 100

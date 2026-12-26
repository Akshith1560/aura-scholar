"use client";
import { useEffect, useState, useCallback } from "react";
import type { client } from "../../lib/studio";
type Props = { request: ReturnType<typeof client>; exam: string };
type Options = {
  chapters: { id: string; name: string; count: number }[];
  mock: boolean;
  years: number[];
};
type Item = {
  kind: "pyq" | "practice";
  section: string;
  prompt: string;
  options: string[];
  choice: number | null;
  marked: boolean;
  visited: boolean;
  time: number;
  key?: number;
  solution?: string;
  trap?: boolean;
};
type Session = {
  id: string;
  version: number;
  seconds: number;
  paused: boolean;
  items: Item[];
  index: number;
  score: number | null;
};

function Clock({ quiz, expire }: { quiz: Session; expire: () => void }) {
  const [left, set] = useState(quiz.seconds);
  useEffect(() => {
    if (quiz.paused) return;
    const end = Date.now() + 1000 * quiz.seconds;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(seconds);
      if (!seconds) {
        clearInterval(timer);
        expire();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [quiz, expire]);
  return (
    <strong role="timer">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left
    </strong>
  );
}

export function Drill({ request, exam }: Props) {
  const [options, configure] = useState<Options>();
  const [chapter, choose] = useState("");
  useEffect(() => {
    const ac = new AbortController();
    request("/quizzes/options?exam_id=" + exam, undefined, ac.signal)
      .then((r) => r.json())
      .then(configure)
      .catch(() => {
        /* Mixed drills remain available. */
      });
    return () => ac.abort();
  }, [request, exam]);
  const [quiz, set] = useState<Session | null>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  useEffect(() => {
    const ac = new AbortController();
    request("/quizzes?exam_id=" + exam, undefined, ac.signal)
      .then((r) => r.json())
      .then(set)
      .catch((e) => {
        if (!ac.signal.aborted) fail(e.message);
      });
    return () => ac.abort();
  }, [request, exam]);
  const change = useCallback(
    async (action: string, extra: object = {}) => {
      wait(true);
      fail("");
      try {
        const r = quiz
          ? await request("/quizzes/" + quiz.id, {
              version: quiz.version,
              action,
              ...extra,
            })
          : await request("/quizzes", {
              exam_id: exam,
              mode: action === "start" ? "drill" : action,
              ...extra,
            });
        set(await r.json());
      } catch (e) {
        fail(e instanceof Error ? e.message : "Reload to check saved answers.");
      } finally {
        wait(false);
      }
    },
    [quiz, request, exam],
  );
  const expire = useCallback(() => {
    void change("sync");
  }, [change]);
  const item = quiz?.items[quiz.index];
  function save(fields: object) {
    void change("save", {
      choice: item?.choice,
      marked: item?.marked,
      ...fields,
    });
  }
  return (
    <section className="cycle">
      <small>EXAM PRACTICE</small>
      {error && (
        <div role="alert">
          {error}{" "}
          <button onClick={() => location.reload()}>Reload session</button>
        </div>
      )}
      {quiz === undefined && !error && <p>Checking for a saved drill…</p>}
      {quiz === null && (
        <>
          <h2>Timed drill</h2>
          {options && (
            <label>
              Drill focus
              <select value={chapter} onChange={(e) => choose(e.target.value)}>
                <option value="">Mixed · up to 10 questions</option>
                {options.chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </label>
          )}
          <p>
            Allow 54 seconds per question. Each correct answer earns one mark.
            Answers save as you go.
          </p>
          <button
            disabled={busy}
            className="primary"
            onClick={() => change("start", { chapter_id: chapter || null })}
          >
            Start timed drill
          </button>
          <button disabled={busy} onClick={() => change("sprint")}>
            Sprint · 8 questions in 5 minutes
          </button>
          {options?.mock && (
            <button disabled={busy} onClick={() => change("mock")}>
              Full mock · 180 min
            </button>
          )}
          {options?.years.map((year) => (
            <button
              key={year}
              disabled={busy}
              onClick={() => change("paper", { year })}
            >
              {year} paper
            </button>
          ))}
          {options && !options.mock && (
            <p>
              Full mocks unlock when all four sections have enough questions for
              a 200-question exam.
            </p>
          )}
        </>
      )}
      {quiz &&
        item &&
        (quiz.score !== null ? (
          <>
            <h2>
              {quiz.score} of {quiz.items.length} correct
            </h2>
            <p>Find your missed questions in Mistakes and Flashcards.</p>
            {quiz.items.map((q, i) => (
              <details key={i}>
                <summary>
                  {i + 1} · {q.section} ·{" "}
                  {q.choice === q.key ? "Correct" : "Review"} ·{" "}
                  {Math.round(q.time)}s {q.trap && "· Time trap"}
                </summary>
                <p>{q.prompt}</p>
                <p>
                  Your answer ·{" "}
                  {q.choice === null ? "Skipped" : q.options[q.choice]}
                </p>
                <p>Correct answer · {q.options[q.key!]}</p>
                <p>{q.solution}</p>
              </details>
            ))}
            <button onClick={() => set(null)}>New drill</button>
          </>
        ) : (
          <>
            <div className="actions">
              <Clock key={quiz.version} quiz={quiz} expire={expire} />
              <button
                disabled={busy}
                onClick={() => change(quiz.paused ? "resume" : "pause")}
              >
                {quiz.paused ? "Resume" : "Pause"}
              </button>
            </div>
            {quiz.paused ? (
              <p>Paused. Resume on any signed-in device.</p>
            ) : (
              <fieldset disabled={busy || quiz.seconds === 0}>
                <small>
                  {item.kind === "pyq" ? "Adapted PYQ" : "Practice"} ·{" "}
                  {item.section} · {quiz.index + 1} / {quiz.items.length}
                </small>
                <h2>{item.prompt}</h2>
                <div className="choices">
                  {item.options.map((o, i) => (
                    <button
                      key={i}
                      aria-pressed={item.choice === i}
                      onClick={() => save({ choice: i })}
                    >
                      {String.fromCharCode(65 + i)} · {o}
                    </button>
                  ))}
                </div>
                <button onClick={() => save({ choice: null })}>
                  Clear answer
                </button>
                <button
                  aria-pressed={item.marked}
                  onClick={() => save({ marked: !item.marked })}
                >
                  {item.marked ? "Unmark" : "Mark for review"}
                </button>
                <div role="group" aria-label="Sections">
                  {Array.from(new Set(quiz.items.map((q) => q.section))).map(
                    (section) => (
                      <button
                        key={section}
                        aria-pressed={item.section === section}
                        onClick={() =>
                          save({
                            target: quiz.items.findIndex(
                              (q) => q.section === section,
                            ),
                          })
                        }
                      >
                        {section}
                      </button>
                    ),
                  )}
                </div>
                <div role="group" aria-label="Question navigator">
                  {quiz.items.map((q, i) => (
                    <button
                      key={i}
                      aria-current={i === quiz.index ? "step" : undefined}
                      onClick={() => save({ target: i })}
                    >
                      {i + 1} ·{" "}
                      {q.marked
                        ? "Marked"
                        : q.choice !== null
                          ? "Answered"
                          : q.visited
                            ? "Skipped"
                            : "Unseen"}
                    </button>
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Submit with " +
                          quiz.items.filter((q) => q.choice === null).length +
                          " unanswered?",
                      )
                    )
                      void change("submit");
                  }}
                >
                  Finish drill
                </button>
              </fieldset>
            )}
          </>
        ))}
    </section>
  );
}

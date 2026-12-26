"use client";
import dynamic from "next/dynamic";
const Trends = dynamic(() => import("./trends"), { ssr: false });
import { useEffect, useState } from "react";
import type { client } from "../../lib/studio";
type Mistake = {
  id: string;
  prompt: string;
  answer: string;
  cause: string;
  solution: string;
};
type Card = { id: string; front: string; back: string; reps: number };
type Report = {
  time_traps: number;
  causes: Record<string, number>;
  measured: {
    id: string;
    unit: string;
    accuracy: number;
    attempts: number;
    seconds: number;
    mastery: number;
    recall: number[];
    weight: number;
  }[];
  projection?: { score: number; maximum: number; readiness: number } | null;
  history: { id: string; at: string; score: number; total: number }[];
  unassessed: number;
  priorities: {
    chapter: string;
    mastery: number | null;
    recall: number | null;
  }[];
};
type Props = {
  exam: string;
  request: ReturnType<typeof client>;
  screen: "analytics" | "mistakes" | "flashcards";
};
const causes = [
  "Concept gap",
  "Formula slip",
  "Calculation error",
  "Misread question",
  "Time pressure",
];

export function Revision({ request, exam, screen }: Props) {
  const [data, set] = useState<Report | Mistake[] | Card[]>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [notice, announce] = useState("");
  const url = "/" + screen + "?exam_id=" + exam;
  useEffect(() => {
    const ac = new AbortController();
    request(url, undefined, ac.signal)
      .then((r) => r.json())
      .then(set)
      .catch((e) => {
        if (!ac.signal.aborted) fail(e.message);
      });
    return () => ac.abort();
  }, [request, url]);
  async function save(id: string, body: object) {
    wait(true);
    fail("");
    try {
      const result = await (
        await request("/" + screen + "/" + id, body)
      ).json();
      announce(
        result.due
          ? "Next review · " + new Date(result.due).toLocaleString()
          : "Notebook updated.",
      );
      set(await (await request(url)).json());
    } catch (e) {
      fail(e instanceof Error ? e.message : "Reload to check recent changes.");
    } finally {
      wait(false);
    }
  }
  const card =
    screen === "flashcards" ? (data as Card[] | undefined)?.[0] : undefined;
  return (
    <section className="cycle">
      <h2>
        {
          {
            analytics: "Study progress",
            mistakes: "Mistake notebook",
            flashcards: "Active recall",
          }[screen]
        }
      </h2>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && !Array.isArray(data) && (
        <>
          <p>
            {data.unassessed} units still need assessment. Drill results cover
            only the questions attempted.
          </p>
          {data.projection && (
            <p>
              Estimated score · {data.projection.score.toFixed(1)} /{" "}
              {data.projection.maximum} ·{" "}
              {Math.round(data.projection.readiness * 100)}% readiness
            </p>
          )}
          {data.history.length > 1 && <Trends results={data.history} />}
          <h3>Recent results</h3>
          {!data.history.length && (
            <p>Finish a drill to see your first result.</p>
          )}
          {data.history.map((s) => (
            <div className="grade" key={s.id}>
              <span>{new Date(s.at).toLocaleDateString()}</span>
              <meter aria-label="Score" value={s.score} max={s.total} />
              <b>
                {s.score}/{s.total}
              </b>
            </div>
          ))}
          {data.history.length > 0 && (
            <>
              <h3>Review patterns</h3>
              <p>
                {data.time_traps} missed questions took over two minutes in
                these attempts.
              </p>
              {Object.entries(data.causes).map(([cause, count]) => (
                <p key={cause}>
                  {cause.toLowerCase().replaceAll("_", " ")} · {count} open
                </p>
              ))}
              <h3>Assessed chapters</h3>
              <p>
                Lowest mastery first. Estimated recall assumes no further
                review. Chapter marks are planning estimates.
              </p>
              {data.measured.map((unit) => (
                <details key={unit.id}>
                  <summary>
                    {unit.unit} · {Math.round(unit.mastery * 100)}% mastery
                  </summary>
                  <p>
                    {unit.attempts} attempts · {Math.round(unit.accuracy * 100)}
                    % accuracy · {unit.seconds}s average ·{" "}
                    {unit.weight.toFixed(1)} estimated marks
                  </p>
                  {unit.recall.map((prob, i) => (
                    <div className="grade" key={i}>
                      <span>{["Now", "Tomorrow", "7 days", "30 days"][i]}</span>
                      <meter
                        aria-label="Estimated recall"
                        value={prob}
                        max={1}
                      />
                      {Math.round(prob * 100)}%
                    </div>
                  ))}
                </details>
              ))}
            </>
          )}
          <h3>Study next</h3>
          {data.priorities.map((p) => (
            <article key={p.chapter}>
              <strong>{p.chapter}</strong>
              <p>
                {p.mastery === null
                  ? "Unassessed"
                  : Math.round(p.mastery * 100) + "% mastery"}
                {p.recall !== null &&
                  " · " + Math.round(p.recall * 100) + "% estimated recall"}
              </p>
            </article>
          ))}
        </>
      )}
      {Array.isArray(data) && !data.length && (
        <p>
          {screen === "mistakes"
            ? "No open mistakes."
            : "No cards due right now."}{" "}
          Complete a timed drill to add missed questions here.
        </p>
      )}
      {card && (
        <article key={card.id}>
          <small>{(data as Card[]).length} DUE</small>
          <h3>{card.front}</h3>
          <details>
            <summary>Reveal answer</summary>
            <p>{card.back}</p>
            <p>How easily did you recall it?</p>
            {["Again", "Hard", "Good", "Easy"].map((label, i) => (
              <button
                key={label}
                disabled={busy}
                onClick={() =>
                  save(card.id, { rating: i + 1, reps: card.reps })
                }
              >
                {label}
              </button>
            ))}
          </details>
        </article>
      )}
      {screen === "mistakes" &&
        (data as Mistake[] | undefined)?.map((m) => (
          <article key={m.id}>
            <h3>{m.prompt}</h3>
            <p>
              {m.answer} · {m.solution}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                void save(m.id, {
                  cause: fields.get("cause"),
                  resolved: fields.has("resolved"),
                });
              }}
            >
              <label>
                What went wrong?
                <select
                  name="cause"
                  required
                  defaultValue={m.cause === "UNCLASSIFIED" ? "" : m.cause}
                >
                  <option value="" disabled>
                    Choose a cause
                  </option>
                  {causes.map((c) => (
                    <option
                      key={c}
                      value={c.toUpperCase().replaceAll(" ", "_")}
                    >
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input type="checkbox" name="resolved" />I can solve this now
              </label>
              <button disabled={busy}>Save diagnosis</button>
            </form>
          </article>
        ))}
    </section>
  );
}

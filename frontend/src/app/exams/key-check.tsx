import { useState } from "react";
import { matches } from "../../lib/exams/grade";
import type { Paper } from "../../lib/exams/library";

export function KeyCheck({ paper }: { paper: Paper }) {
  const [index, select] = useState(0);
  const [entry, write] = useState("");
  const [checked, show] = useState(false);
  const key = paper.answers?.[index];
  if (!paper.pages) return null;
  const type = key?.slice(0, 3);
  const gradable = key && key !== "MTA";
  function change(i: number) {
    select(i);
    write("");
    show(false);
  }
  return (
    <details>
      <summary>Check a response against the key</summary>
      <p>
        Read the question in the source PDF, then enter your response here. Keys
        are extracted automatically. Confirm disputed results with the linked
        answer key.
      </p>
      <form
        className="key-check"
        onSubmit={(event) => {
          event.preventDefault();
          show(true);
        }}
      >
        <label>
          Question
          <select
            value={index + 1}
            onChange={(e) => change(Number(e.target.value) - 1)}
          >
            {paper.pages.map((_, i) => (
              <option value={i + 1} key={i}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <a
          href={paper.url + "#page=" + paper.pages[index]}
          target="_blank"
          rel="noreferrer"
        >
          Read Q{index + 1} ↗
        </a>
        {gradable && (
          <>
            <label>
              {type === "NAT"
                ? "Numerical answer"
                : type === "MSQ"
                  ? "All correct letters, e.g. AC"
                  : "One letter, A to D"}
              <input
                value={entry}
                required
                maxLength={40}
                onChange={(e) => {
                  write(e.target.value);
                  show(false);
                }}
              />
            </label>
            <button className="ex-primary">Check response</button>
          </>
        )}
      </form>
      <p>
        {!key
          ? "Check the original answer key for this question."
          : type === "MTA"
            ? "Marks awarded to all candidates. This question is excluded from grading."
            : type === "NAT"
              ? "Keep intermediate values unrounded. Check units before entering the final number."
              : type === "MSQ"
                ? "Evaluate each option independently. A single counterexample rules out a universal claim."
                : "Eliminate options that contradict the stated conditions before calculating."}
      </p>
      {checked && gradable && (
        <div role="status">
          <strong>
            {matches(key, entry) ? "Correct" : "Check your answer"} ·{" "}
            {key.slice(4)}
          </strong>
          {index + 1 < paper.pages.length && (
            <button onClick={() => change(index + 1)}>Next question →</button>
          )}
        </div>
      )}
    </details>
  );
}

import { useState } from "react";
import { example, methods } from "../../lib/exams/mental";

export function Mental() {
  const [method, choose] = useState(0);
  const [step, go] = useState(0);
  const [entry, write] = useState("");
  const [hint, show] = useState(false);
  const [checked, check] = useState(false);
  const task = example(method, step);
  function reset(i: number) {
    go(i);
    write("");
    show(false);
    check(false);
  }
  return (
    <details className="exam-card">
      <summary>Vedic-style mental maths · 6 techniques</summary>
      <form
        className="key-check"
        onSubmit={(e) => {
          e.preventDefault();
          check(true);
        }}
      >
        <label>
          Technique
          <select
            value={method}
            onChange={(e) => {
              choose(Number(e.target.value));
              reset(0);
            }}
          >
            {methods.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          {task.prompt}
          <input
            type="text"
            pattern="[0-9]+"
            inputMode="numeric"
            maxLength={8}
            required
            value={entry}
            onChange={(e) => {
              write(e.target.value);
              check(false);
            }}
          />
        </label>
        <button className="ex-primary">Check calculation</button>
      </form>
      {!hint && !checked && (
        <button onClick={() => show(true)}>Give me a hint</button>
      )}
      {(hint || checked) && <aside>{task.hint}</aside>}
      {checked && (
        <div role="status">
          <strong>
            {Number(entry) === task.value
              ? "Correct"
              : "Answer · " + task.value}
          </strong>
          <p>{task.work}</p>
        </div>
      )}
      <button onClick={() => reset((step + 1) % 19)}>Another example →</button>
    </details>
  );
}

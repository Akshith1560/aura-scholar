import Link from "next/link";
import { useState } from "react";
import { client } from "../../lib/studio";

export function Solver({ api, initial }: { api: string; initial: string }) {
  const [busy, setBusy] = useState(false);
  const [result, show] = useState("");
  return (
    <details className="exam-card paper-solver">
      <summary>Solve a question from any exam</summary>
      <p>
        <Link href="/studio">Sign in to Studio</Link> first. Submitting sends
        these two fields to the configured AI provider. Leave out personal
        information. Check the explanation against your answer key.
      </p>
      <form
        onChange={() => show("")}
        onSubmit={async (event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          setBusy(true);
          show("");
          try {
            const response = await client(api)(
              "/tutor/paper-solution",
              Object.fromEntries(fields),
            );
            show((await response.json()).solution);
          } catch (error) {
            show(error instanceof Error ? error.message : "Tutor unavailable.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Exam name
          <input
            name="exam"
            required
            maxLength={100}
            defaultValue={initial}
            disabled={busy}
          />
        </label>
        <label>
          Question and options
          <textarea
            rows={5}
            name="question"
            required
            maxLength={5000}
            disabled={busy}
          />
        </label>
        <button disabled={busy}>
          {busy ? "Solving…" : "Explain the quickest method"}
        </button>
      </form>
      <div role="status">{result}</div>
    </details>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { Section } from "../lib/live";
import type { env } from "../lib/env";
import fallback from "../lib/syllabus.json";

type Branch = keyof typeof fallback.syllabi;
export const branches = Object.keys(fallback.syllabi) as Branch[];
function demo(branch: Branch): Section[] {
  return ([branch, "Mathematics", "Physics", "Chemistry"] as const).map(
    (key) => ({
      name: key === branch ? branch + " Engineering" : key,
      chapters: fallback.units[key],
    }),
  );
}
export function Catalogue({
  branch,
  config,
}: {
  branch: Branch;
  config: typeof env;
}) {
  const [state, set] = useState<Section[] | "error" | null>(() =>
    config.demo === "true" ? demo(branch) : null,
  );
  const [retry, again] = useState(0);
  useEffect(() => {
    if (config.demo === "true") return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let current = true;
    import("../lib/live")
      .then(({ load }) => load(config.api!, branch, controller.signal))
      .then((data) => {
        if (current) set(data);
      })
      .catch(() => {
        if (current) set("error");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      current = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [branch, retry, config]);
  return (
    <section className="catalogue meta-card">
      <h2>{branch} syllabus</h2>
      <p>
        2026 syllabus ·{" "}
        {config.demo === "true" ? "Built-in catalogue" : "Live catalogue"}
      </p>
      {state === null ? (
        <p role="status">Loading units.</p>
      ) : state === "error" ? (
        <button
          onClick={() => {
            set(null);
            again(retry + 1);
          }}
        >
          Couldn&apos;t load units. Retry
        </button>
      ) : !state.length ? (
        <p>No units available for this branch.</p>
      ) : (
        <div className="meta-bento" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
          {state.map((s) => (
            <details key={s.name} className="meta-card meta-card--soft">
              <summary>
                {s.name} · {s.chapters.length} units
              </summary>
              <ol>
                {s.chapters.map((c) => (
                  <li key={c.name}>
                    {c.name}
                    <div>{c.topics.join(" · ")}</div>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

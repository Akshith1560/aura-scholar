"use client";
import { useEffect, useState } from "react";
import { z } from "zod/mini";
import { env } from "../lib/env";
import fallback from "../lib/syllabus.json";

const section = z.object({
  name: z.string(),
  chapters: z.array(
    z.object({ name: z.string(), topics: z.array(z.string()) }),
  ),
});
type Section = z.infer<typeof section>;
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
async function load(branch: Branch, signal: AbortSignal): Promise<Section[]> {
  async function get(path: string) {
    const r = await fetch(
      env.api!.replace(/\/$/, "") + "/api/v1/exams" + path,
      { signal },
    );
    if (!r.ok) throw Error("Catalogue unavailable");
    return r.json();
  }
  const exams = z
    .array(
      z.object({
        id: z.uuid(),
        branch: z.nullable(z.string()),
        code: z.string(),
      }),
    )
    .parse(await get(""));
  const exam = exams.find((e) => e.code === "TG-ECET-2027-" + branch);
  if (!exam) return [];
  return z
    .object({ subjects: z.array(section) })
    .parse(await get("/" + exam.id + "/tree")).subjects;
}
export function Catalogue({ branch }: { branch: Branch }) {
  const [state, set] = useState<Section[] | "error" | null>(() =>
    env.demo === "true" ? demo(branch) : null,
  );
  const [retry, again] = useState(0);
  useEffect(() => {
    if (env.demo === "true") return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let current = true;
    load(branch, controller.signal)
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
  }, [branch, retry]);
  return (
    <section className="catalogue">
      <h2>{branch} syllabus</h2>
      <p>
        2026 syllabus ·{" "}
        {env.demo === "true" ? "Built-in catalogue" : "Live catalogue"}
      </p>
      {state === null ? (
        <p role="status">Loading units…</p>
      ) : state === "error" ? (
        <button
          onClick={() => {
            set(null);
            again(retry + 1);
          }}
        >
          Couldn’t load units. Retry
        </button>
      ) : !state.length ? (
        <p>No units available for this branch.</p>
      ) : (
        state.map((s) => (
          <details key={s.name}>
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
        ))
      )}
    </section>
  );
}

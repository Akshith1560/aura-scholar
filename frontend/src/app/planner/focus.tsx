"use client";
import { useState, useEffect } from "react";
import { allocate } from "../../plan";
export function Focus({
  branch,
  minutes,
}: {
  branch: string;
  minutes: number;
}) {
  const names = [
    branch + " Engineering",
    "Mathematics",
    "Physics",
    "Chemistry",
  ];
  const [blocks, plan] = useState(() => allocate(minutes));
  const [index, go] = useState(0);
  const [seconds, set] = useState(Math.min(25, blocks[0]) * 60);
  const [running, run] = useState(false);
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    let elapsed = 0;
    const id = setInterval(() => {
      const current = Math.floor((Date.now() - start) / 1000);
      const delta = current - elapsed;
      elapsed = current;
      if (delta) set((s) => Math.max(0, s - delta));
    }, 250);
    return () => clearInterval(id);
  }, [running]);
  if (index >= blocks.length)
    return (
      <section>
        <h2>Schedule complete</h2>
        <p>Take a break before your next drill.</p>
      </section>
    );
  function advance(skip: boolean) {
    run(false);
    const next = [...blocks];
    const chunk = Math.min(25, next[index]);
    next[index] -= chunk;
    if (skip && index < next.length - 1)
      for (let i = 0; i < chunk; i++)
        next[index + 1 + (i % (next.length - index - 1))]++;
    const target = next[index] === 0 ? index + 1 : index;
    plan(next);
    go(target);
    set(Math.min(25, next[target] ?? 0) * 60);
  }
  return (
    <section>
      <small>FOCUS BLOCK · UP TO 25 MIN</small>
      <h2>{names[index]}</h2>
      <h3 role="timer">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </h3>
      <button
        className="primary"
        disabled={!seconds}
        onClick={() => run(!running)}
      >
        {!seconds ? "Time is up" : running ? "Pause" : "Start focus"}
      </button>
      <button onClick={() => advance(false)}>Complete block</button>
      {index < 3 && (
        <button
          disabled={running || seconds !== Math.min(25, blocks[index]) * 60}
          onClick={() => advance(true)}
        >
          Redistribute block
        </button>
      )}
      {blocks.map((m, i) => (
        <div className="grade" key={i}>
          {names[i]}
          <meter aria-label={names[i]} value={m} max={minutes} />
          {m} min
        </div>
      ))}
      <a
        download={"focus-" + branch + ".txt"}
        href={
          "data:text/plain;charset=utf-8," +
          encodeURIComponent(
            blocks.map((m, i) => names[i] + " · " + m + " min").join("\n"),
          )
        }
      >
        Save remaining blocks for offline use
      </a>
      <p>
        Redistributing an untouched block shares its minutes across later
        subjects. This timer resets on reload.
      </p>
    </section>
  );
}

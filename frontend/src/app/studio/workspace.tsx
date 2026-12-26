"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { branches } from "../catalogue";
import { Preferences } from "../preferences";
import { PrivateStudio } from "./private";
import questions from "../../lib/practice.json";
import syllabus from "../../lib/syllabus.json";

export function Studio({ branch, api }: { branch: string; api?: string }) {
  const path = usePathname();
  const [selected, set] = useState(branches.find((b) => b === branch) ?? "ECE");
  return (
    <>
      <header>
        <span className="brand">Aura Scholar</span>
        <select
          aria-label="Diploma branch"
          value={selected}
          onChange={(e) => set(branches[e.target.selectedIndex])}
        >
          {branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <Preferences />
      </header>
      <small>TG ECET · {selected}</small>
      <h1>{api ? "Study studio" : "Practice set"}</h1>
      {!api && !["/studio", "/practice"].includes(path) && (
        <p>
          Demo mode includes public practice. Sign-in, personal results and
          private tools require a live API.
        </p>
      )}
      {api ? (
        <PrivateStudio key={selected} api={api} branch={selected} />
      ) : (
        <Practice key={selected} branch={selected} />
      )}
    </>
  );
}

function Practice({ branch }: { branch: (typeof branches)[number] }) {
  const set = questions.filter((q) =>
    [branch, "Mathematics", "Chemistry", "Physics"].includes(q.section),
  );
  const [answers, save] = useState<number[]>([]);
  const [step, go] = useState(0);
  const q = set[step];
  const answered = answers[step] !== undefined;
  const score = answers.filter((a, i) => a === set[i].answer).length;
  if (!q)
    return (
      <section>
        <h2>
          {score} of {set.length} correct
        </h2>
        <p>
          These four adapted questions are a short drill. They don’t predict
          your exam score.
        </p>
        {set.map((item, i) => (
          <details key={item.section}>
            <summary>
              {item.section} ·{" "}
              {answers[i] === item.answer ? "Correct" : "Review"}
            </summary>
            <p>{item.stem}</p>
            <p>Answer · {item.options[item.answer]}</p>
            <p>{item.solution}</p>
          </details>
        ))}
        <button
          className="primary"
          onClick={() => {
            go(0);
            save([]);
          }}
        >
          Try again
        </button>
      </section>
    );
  return (
    <section>
      <small>
        QUESTION {step + 1} / {set.length} · {q.section.toUpperCase()}
      </small>
      <h2>{q.stem}</h2>
      <div className="choices">
        {q.options.map((option, i) => (
          <button
            key={i}
            disabled={answered}
            data-outcome={
              answered
                ? i === q.answer
                  ? "correct"
                  : i === answers[step]
                    ? "wrong"
                    : undefined
                : undefined
            }
            onClick={() => save([...answers, i])}
          >
            {String.fromCharCode(65 + i)} · {option}
          </button>
        ))}
      </div>
      {answered && (
        <div role="status">
          <h3>
            {answers[step] === q.answer ? "Correct" : "Review this answer"}
          </h3>
          <p>{q.solution}</p>
          <button className="primary" onClick={() => go(step + 1)}>
            {step === set.length - 1 ? "See results" : "Next question"}
          </button>
        </div>
      )}
      <a
        target="_blank"
        rel="noreferrer"
        href={syllabus.papers[q.section === branch ? branch : "Chemical"]}
      >
        Adapted from 2025 · Question {q.number} ↗
      </a>
    </section>
  );
}

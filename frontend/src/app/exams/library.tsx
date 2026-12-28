"use client";
import { Solver } from "./solver";
import { Mental } from "./mental";
import { readPack } from "../../lib/exams/import";
import { KeyCheck } from "./key-check";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Orbit,
  Search,
} from "lucide-react";
import {
  countries,
  bank,
  labels,
  type Practice,
  type Paper,
} from "../../lib/exams/library";
import {
  emptyProgress,
  getAnswer,
  score as scoreProgress,
  setAnswer,
  type ProgressRef,
} from "../../lib/exams/progress";
import tracks from "../../lib/exams/tracks.json";

export default function Library({
  api,
  years,
  indexed,
  total,
}: {
  api?: string;
  years: number[];
  indexed: number;
  total: number;
}) {
  const [pack, load] = useState<ReturnType<typeof readPack>>();
  const [error, fail] = useState("");
  const [id, select] = useState("");
  const [search, filter] = useState("");
  const [tab, open] = useState<"practice" | "papers">("practice");
  const track = tracks.find((t) => t.id === id);
  const list = tracks.filter((t) =>
    [t.name, t.aliases, t.focus]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const set = bank.filter((q) => q.exams.includes(id));
  function choose(code: string) {
    load(undefined);
    fail("");
    select(code);
    open("practice");
    window.scrollTo(0, 0);
  }
  return (
    <main className="exam-hub">
      <nav aria-label="Exam library">
        <Link href="/" className="brand">
          <Orbit aria-hidden="true" /> Aura Scholar
        </Link>
        {track || pack ? (
          <button onClick={() => choose("")}>All exams</button>
        ) : (
          <Link href="/">TG ECET planner</Link>
        )}
      </nav>
      <section className="exam-intro">
        <small>{track ? "STUDY ROOM" : "EXAM LIBRARY"}</small>
        <h1>{pack?.exam ?? track?.name ?? "What are you preparing for?"}</h1>
        <p>
          {(pack
            ? "Local practice file · supplied answers have not been verified"
            : undefined) ??
            track?.focus ??
            "Choose an exam for short practice sets, worked solutions and mental maths. Browse the archive for full papers."}
        </p>
        {track && (
          <a href={track.site} target="_blank" rel="noreferrer">
            Exam authority <ArrowUpRight size={16} />
          </a>
        )}
      </section>
      {api && !pack && (
        <Solver key={id} api={api} initial={track?.name ?? ""} />
      )}
      <div className="mode-switch">
        <button
          aria-pressed={tab === "practice"}
          onClick={() => open("practice")}
        >
          {track || pack ? "Practice" : "Choose exam"}
        </button>
        <button aria-pressed={tab === "papers"} onClick={() => open("papers")}>
          Paper archive
        </button>
      </div>
      {tab === "papers" ? (
        <Archive
          key={id}
          initial={id}
          years={years}
          total={total}
          indexed={indexed}
        />
      ) : pack ? (
        <Drill items={pack.items} local />
      ) : track ? (
        <Drill key={track.id} items={set} />
      ) : (
        <>
          <Mental />
          <label className="exam-search">
            <Search aria-hidden="true" size={20} />
            <input
              aria-label="Find an exam"
              type="search"
              value={search}
              onChange={(e) => filter(e.target.value)}
              placeholder="Search SAT, EAMCET, GATE…"
            />
          </label>
          {!list.length && (
            <p>
              No matching practice set. Try the paper archive or another exam
              name.
            </p>
          )}
          <div className="exam-grid">
            {list.map((t) => (
              <button key={t.id} onClick={() => choose(t.id)}>
                <strong>
                  {t.name}
                  <ArrowRight size={18} />
                </strong>
                <span>{t.focus}</span>
                <small>
                  {bank.filter((q) => q.exams.includes(t.id)).length} questions
                </small>
              </button>
            ))}
          </div>
          <details className="exam-card">
            <summary>Practice with your own question file</summary>
            <p>
              Use the JSON template below. Include the source, question numbers,
              worked solutions and quick methods. Answer numbers start at zero.
              Files stay in this tab and clear on reload.
            </p>
            <a href="/practice-pack.json" download>
              Download example JSON
            </a>
            <label className="exam-search">
              Load JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.currentTarget.files?.[0];
                  if (!file) return;
                  try {
                    if (file.size > 3000000) throw Error();
                    const data = readPack(await file.text());
                    load(data);
                    fail("");
                    window.scrollTo(0, 0);
                  } catch {
                    fail(
                      "Use a valid JSON file up to 3 MB with unique question numbers, distinct options and valid answers.",
                    );
                  }
                }}
              />
            </label>
            {error && <p role="alert">{error}</p>}
          </details>
        </>
      )}
    </main>
  );
}

function Drill({
  items,
  local = false,
}: {
  items: Practice[];
  local?: boolean;
}) {
  const [answers, save] = useState<ProgressRef>({});
  const [i, go] = useState(0);
  const [hint, reveal] = useState(false);
  const q = items[i];
  const { correct } = scoreProgress(answers, items);
  if (!q)
    return (
      <section className="exam-card">
        <small>SESSION COMPLETE</small>
        <h2>
          {correct} of {items.length} correct
        </h2>
        {items.map((item, j) => (
          <details key={j}>
            <summary>
              {j + 1} · {item.topic} ·{" "}
              {answers[j] === item.answer ? "Correct" : "Review"}
            </summary>
            <p>{item.stem}</p>
            <p>Answer · {item.options[item.answer]}</p>
            <p>{item.shortcut}</p>
            <p>{item.solution}</p>
          </details>
        ))}
        <button
          className="ex-primary"
          onClick={() => {
            save({});
            go(0);
          }}
        >
          Try again
        </button>
      </section>
    );
  const answered = q.id in answers;
  return (
    <section className="exam-card">
      <div className="ex-meta">
        <small>
          {q.topic} · {i + 1} / {items.length}
        </small>
        {q.source ? (
          <a href={q.source.url} target="_blank" rel="noreferrer">
            {local ? "Local" : "Adapted"} · {q.source.paper} {q.source.year} Q
            {q.source.number}
            {q.source.part && "." + q.source.part} ↗
          </a>
        ) : (
          <span>Original practice</span>
        )}
      </div>
      <progress
        aria-label="Questions answered"
        max={items.length}
        value={answers.length}
      />
      <h2>{q.stem}</h2>
      {q.options.map((o, j) => (
        <button
          className="ex-option"
          key={o}
          disabled={answered}
          onClick={() => save(setAnswer(answers, q.id, j))}
          data-state={
            answered
              ? j === q.answer
                ? "correct"
                : answers[q.id] === j
                  ? "wrong"
                  : ""
              : ""
          }
        >
          <b>{String.fromCharCode(65 + j)}</b>
          {o}
        </button>
      ))}
      {!answered && !hint && (
        <button onClick={() => reveal(true)}>
          <BookOpen size={17} /> Show quick method
        </button>
      )}
      {(hint || answered) && (
        <aside>
          <strong>Quick method</strong>
          <p>{q.shortcut}</p>
        </aside>
      )}
      {answered && (
        <div role="status">
          <h3>
            {answers[q.id] === q.answer
              ? "Correct"
              : "Answer · " + q.options[q.answer]}
          </h3>
          <p>{q.solution}</p>
          <button
            className="ex-primary"
            onClick={() => {
              go(i + 1);
              reveal(false);
            }}
          >
            {i + 1 === items.length ? "See results" : "Next question"}
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}

function Archive({
  initial,
  years,
  total,
  indexed,
}: {
  initial: string;
  years: number[];
  total: number;
  indexed: number;
}) {
  const [exam, setExam] = useState(initial);
  const [country, setCountry] = useState("");
  const [kind, setKind] = useState("");
  const [year, setYear] = useState("");
  const [q, search] = useState("");
  const [offset, page] = useState(0);
  const [result, set] = useState<{ total: number; rows: Paper[] } | null>();
  const params = new URLSearchParams({
    exam,
    year,
    country,
    kind,
    q,
    offset: String(offset),
  }).toString();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/exams/archive?" + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) set(data);
      } catch {
        if (!controller.signal.aborted) set(null);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params]);
  function change() {
    page(0);
    set(undefined);
  }
  function move(n: number) {
    set(undefined);
    page(n);
  }
  return (
    <section className="paper-shelf">
      <p>
        {total.toLocaleString("en-US")} document links ·{" "}
        {indexed.toLocaleString("en-US")} GATE question links. These open source
        PDFs. Practice tests are labeled separately.
      </p>
      <div className="paper-filters">
        <select
          aria-label="Exam country"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setExam("");
            change();
          }}
        >
          <option value="">All countries and regions</option>
          {[...new Set(Object.values(countries))].sort().map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Paper exam"
          value={exam}
          onChange={(e) => {
            setExam(e.target.value);
            change();
          }}
        >
          <option value="">All exams</option>
          {Object.entries(labels)
            .filter(([id]) => !country || countries[id] === country)
            .map(([id, label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
        </select>
        <select
          aria-label="Paper year"
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            change();
          }}
        >
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select
          aria-label="Paper type"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            change();
          }}
        >
          <option value="">All paper types</option>
          <option value="Official paper">Official international papers</option>
          <option value="key">Published answer key</option>
          <option value="memo">Marking guidelines</option>
          <option value="solutions">Worked solution document</option>
          <option value="indexed">Interactive answer checks</option>
          <option value="Third-party copy">Third-party copies</option>
          <option value="Memory-based">Memory-based</option>
          <option value="practice">Practice tests</option>
        </select>
        <input
          type="search"
          aria-label="Paper subject"
          placeholder="Subject, language or publisher"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            change();
          }}
        />
      </div>
      {result === undefined ? (
        <p role="status">Searching papers…</p>
      ) : result === null ? (
        <p role="alert">
          Cannot load the archive. Check your connection and reload.
        </p>
      ) : !result.total ? (
        <p>
          No indexed paper matches these filters. Check the exam authority for
          releases or change the filters.
        </p>
      ) : (
        <>
          <p role="status">
            {offset + 1}–{offset + result.rows.length} of {result.total}
          </p>
          {result.rows.map((p) => (
            <article key={p.url}>
              <small>
                {countries[p.exam]} · {labels[p.exam]} {p.year || "· Practice"}
              </small>
              <h3>{p.title}</h3>
              {p.notice && (
                <p>
                  <strong>Publisher note</strong> · {p.notice}
                </p>
              )}
              {p.sourceUrl ? (
                <p>
                  <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                    {p.publisher} archive ↗
                  </a>{" "}
                  · {p.material}{" "}
                  {p.exam === "enem" && (
                    <span>· {p.url.split("/").pop()?.replace(".pdf", "")}</span>
                  )}
                </p>
              ) : (
                p.publisher && (
                  <p>
                    {p.publisher} · {p.material} · check against the exam
                    authority
                  </p>
                )
              )}
              {p.translations ? (
                <TranslatedPaper paper={p} />
              ) : (
                <a href={p.url} target="_blank" rel="noreferrer">
                  Open PDF ↗
                </a>
              )}
              {p.key && (
                <a href={p.key} target="_blank" rel="noreferrer">
                  Answer key ↗
                </a>
              )}
              {p.solutionUrl && (
                <a href={p.solutionUrl} target="_blank" rel="noreferrer">
                  Worked solutions ↗
                </a>
              )}
              {p.answers && <KeyCheck paper={p} />}
              {p.pages && (
                <details>
                  <summary>Jump to a question</summary>
                  <p>
                    Page numbers are extracted automatically. Check the printed
                    number in the PDF.
                  </p>
                  <div className="ex-jumps">
                    {p.pages.map((n, i) => (
                      <a
                        key={i}
                        href={p.url + "#page=" + n}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={"Question " + (i + 1)}
                      >
                        {i + 1}
                      </a>
                    ))}
                  </div>
                </details>
              )}
            </article>
          ))}
          <button disabled={!offset} onClick={() => move(offset - 15)}>
            Previous
          </button>
          <button
            disabled={offset + 15 >= result.total}
            onClick={() => move(offset + 15)}
          >
            Next papers
          </button>
        </>
      )}
    </section>
  );
}

function TranslatedPaper({ paper }: { paper: Paper }) {
  const [language, choose] = useState("English");
  const { url, memo, book, insert } =
    paper.translations?.find((t) => t.language === language) ?? paper;
  return (
    <div className="paper-language">
      <label>
        Paper language
        <select
          value={language}
          onChange={(event) => choose(event.target.value)}
        >
          <option>English</option>
          {paper.translations?.map((t) => (
            <option key={t.language}>{t.language}</option>
          ))}
        </select>
      </label>
      <a href={url} target="_blank" rel="noreferrer">
        Open {language} PDF ↗
      </a>
      {memo && (
        <a href={memo} target="_blank" rel="noreferrer">
          Marking guidelines ↗
        </a>
      )}
      {book && (
        <a href={book} target="_blank" rel="noreferrer">
          Blank answer book ↗
        </a>
      )}
      {insert && (
        <a href={insert} target="_blank" rel="noreferrer">
          Addendum ↗
        </a>
      )}
    </div>
  );
}

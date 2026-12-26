"use client";
import dynamic from "next/dynamic";
const Rich = dynamic(() => import("./rich"));
import { useState, useEffect, useMemo, useRef, type FormEvent } from "react";
import {
  client,
  readReply,
  type Message,
  type Thread,
  type Job,
} from "../../lib/studio";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Drill } from "./cycle";
import { Revision } from "./revision";
const pages = [
  "tutor",
  "practice",
  "mistakes",
  "flashcards",
  "analytics",
  "library",
] as const;
type Api = ReturnType<typeof client>;
const modes = {
  auto: "Automatic",
  socratic: "Guided discovery",
  mentor: "Study strategy",
  recommend: "Next activity",
  simplify: "Explain a concept",
  solve: "Solve a problem",
  voice: "Voice revision",
};
function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Unable to connect.";
}
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  async function run(work: () => Promise<void>) {
    setBusy(true);
    fail("");
    try {
      await work();
    } catch (e) {
      fail(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export function PrivateStudio({
  api,
  branch,
}: {
  api: string;
  branch: string;
}) {
  const pathname = usePathname();
  const screen = pages.find((name) => pathname === "/" + name) ?? "tutor";
  const request = useMemo(() => client(api), [api]);
  const [name, setName] = useState<string | null>();
  const [exam, setExam] = useState("");
  const [register, change] = useState(false);
  const { busy, error, run } = useAction();
  const [otp, step] = useState<"password" | "email" | "code">("password");
  const [startup, setStartup] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function init() {
      const rows: { id: string; code: string }[] = await (
        await request("/exams", undefined, signal)
      ).json();
      const selected = rows.find(
        (row) => row.code === "TG-ECET-2027-" + branch,
      );
      if (!selected) throw Error("No catalogue for this branch.");
      setExam(selected.id);
      try {
        const me = await (await request("/auth/me", undefined, signal)).json();
        setName(me.name);
      } catch {
        if (!signal.aborted) setName(null);
      }
    }
    init().catch((e) => {
      if (!signal.aborted) setStartup(errorText(e));
    });
    return () => controller.abort();
  }, [request, branch]);
  if (startup)
    return (
      <section role="alert">
        {startup}
        <button onClick={() => location.reload()}>Reconnect</button>
      </section>
    );
  if (name === undefined) return <p role="status">Checking your account…</p>;
  if (!name)
    return (
      <section>
        <h2>{register ? "Create your account" : "Sign in to study"}</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const body = Object.fromEntries(new FormData(event.currentTarget));
            run(async () => {
              if (otp === "email") {
                await request("/auth/magic-link", body);
                step("code");
                return;
              }
              const result = await request(
                otp === "code"
                  ? "/auth/verify"
                  : register
                    ? "/auth/register"
                    : "/auth/login",
                body,
              );
              setName((await result.json()).name);
            });
          }}
        >
          {register && (
            <label>
              Name
              <input name="name" autoComplete="name" maxLength={80} required />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          {otp === "code" && (
            <label>
              Eight-digit email code
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{8}"
                required
              />
            </label>
          )}
          {otp === "password" && (
            <label>
              Password · 12 or more characters
              <input
                name="password"
                type="password"
                minLength={12}
                maxLength={256}
                autoComplete={register ? "new-password" : "current-password"}
                required
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="primary">
            {otp === "email"
              ? "Email a code"
              : otp === "code"
                ? "Verify code"
                : register
                  ? "Create account"
                  : "Sign in"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              step("password");
              change(!register);
            }}
          >
            {register ? "Use an existing account" : "Create account"}
          </button>
          {!register && (
            <button
              type="button"
              disabled={busy}
              onClick={() => step(otp === "password" ? "email" : "password")}
            >
              {otp === "password" ? "Sign in with email code" : "Use password"}
            </button>
          )}
        </form>
      </section>
    );
  return (
    <>
      <div className="actions">
        <strong>{name}</strong>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await request("/auth/logout", {});
              setName(null);
            })
          }
        >
          Sign out
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <nav className="study-nav" aria-label="Study tools">
        {pages.map((page) => (
          <Link
            key={page}
            href={"/" + page + "?branch=" + encodeURIComponent(branch)}
            aria-current={page === screen ? "page" : undefined}
          >
            {page}
          </Link>
        ))}
      </nav>
      {screen === "tutor" ? (
        <Tutor request={request} exam={exam} />
      ) : screen === "library" ? (
        <Library request={request} exam={exam} />
      ) : screen === "practice" ? (
        <Drill request={request} exam={exam} />
      ) : (
        <Revision key={screen} screen={screen} request={request} exam={exam} />
      )}
    </>
  );
}

function Library({ request, exam }: { request: Api; exam: string }) {
  const [items, setItems] = useState<
    {
      page: number;
      number: number;
      stem: string;
      options: string[];
      concept: string;
    }[]
  >();
  const [jobs, set] = useState<Job[]>([]);
  const [results, found] =
    useState<{ page: number; source_id: string; text: string }[]>();
  const { busy, error, run } = useAction();
  async function reload() {
    const rows: Job[] = await (await request("/ingestion/jobs")).json();
    set(rows.filter((j) => j.exam_id === exam));
  }
  return (
    <section>
      <h2>Private library</h2>
      <p>
        PDF, text, PNG or JPEG · up to 8 MiB. Scans need document AI. If
        enabled, the server sends files and searches to Gemini.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          data.set("exam_id", exam);
          run(async () => {
            await request("/ingestion/upload", data);
            form.reset();
            await reload();
          });
        }}
      >
        <label>
          Document
          <input
            name="file"
            type="file"
            accept=".pdf,.txt,.png,.jpg,.jpeg"
            required
          />
        </label>
        <label>
          Type
          <select name="doc_type">
            <option value="notes">Notes</option>
            <option value="syllabus">Syllabus</option>
            <option value="textbook">Textbook</option>
            <option value="pyq">Past paper</option>
          </select>
        </label>
        <button disabled={busy}>Upload</button>
        <button disabled={busy} type="button" onClick={() => run(reload)}>
          Refresh files
        </button>
      </form>
      {jobs.map((j) => (
        <p key={j.id}>
          {j.filename} · {j.status} {j.error}
          {j.status === "ready" && j.has_candidates && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () =>
                  setItems(
                    (
                      await (
                        await request("/ingestion/jobs/" + j.id + "/candidates")
                      ).json()
                    ).items,
                  ),
                )
              }
            >
              Inspect extracted questions
            </button>
          )}
          {j.status === "failed" && (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await request("/ingestion/jobs/" + j.id + "/retry", {});
                  await reload();
                })
              }
            >
              Retry
            </button>
          )}
        </p>
      ))}
      {items && (
        <div>
          <h3>Unverified suggestions</h3>
          {!items.length && <p>No complete questions found.</p>}
          {items.map((item, index) => (
            <details key={index}>
              <summary>
                Page {item.page} · Q{item.number} · {item.concept}
              </summary>
              <p>{item.stem}</p>
              <ol>
                {item.options.map((option, i) => (
                  <li key={i}>{option}</li>
                ))}
              </ol>
            </details>
          ))}
          <button onClick={() => setItems(undefined)}>Close review</button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const q = new FormData(e.currentTarget).get("q");
          run(async () => {
            found(
              await (
                await request(
                  "/ingestion/search?exam_id=" +
                    exam +
                    "&q=" +
                    encodeURIComponent(String(q)),
                )
              ).json(),
            );
          });
        }}
      >
        <label>
          Search indexed pages
          <input name="q" required maxLength={300} />
        </label>
        <button disabled={busy}>Search</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {results?.length === 0 && <p>No matching pages.</p>}
      {results?.map((r, i) => (
        <details key={i}>
          <summary>
            {jobs.find((j) => j.source_id === r.source_id)?.filename ??
              "Source"}{" "}
            · page {r.page}
          </summary>
          <p>{r.text}</p>
        </details>
      ))}
    </section>
  );
}

function Tutor({ request, exam }: { request: Api; exam: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [id, select] = useState("");
  const [mode, choose] = useState("auto");
  const [history, setHistory] = useState<Message[]>([]);
  const [partial, show] = useState<Message>();
  const [text, write] = useState("");
  const { busy, error, run } = useAction();
  const [sending, setSending] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const [voiceError, voiceFail] = useState("");
  const stopVoice = useRef<() => void>(() => {});
  useEffect(
    () => () => {
      abort.current?.abort();
      stopVoice.current();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function dictate() {
    type Recognition = {
      start: () => void;
      abort: () => void;
      onresult: (e: { results: { transcript: string }[][] }) => void;
      onerror: () => void;
    };
    const host = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Speech = host.SpeechRecognition || host.webkitSpeechRecognition;
    if (!Speech) {
      voiceFail("Dictation is unavailable here. Type your question instead.");
      return;
    }
    stopVoice.current();
    const mic = new Speech();
    stopVoice.current = () => mic.abort();
    mic.onresult = (e) => {
      write(e.results[0][0].transcript);
      voiceFail("");
    };
    mic.onerror = () =>
      voiceFail("Dictation stopped. Check microphone permissions.");
    voiceFail("Listening…");
    mic.start();
  }
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    const image = file instanceof File && file.size > 0;
    const question = text.trim();
    if (!image && !question) {
      run(async () => {
        throw new Error(
          "Enter a question or attach a problem image in Solve mode.",
        );
      });
      return;
    }
    setSending(true);
    run(async () => {
      const controller = new AbortController();
      abort.current = controller;
      try {
        let current = id;
        if (!current) {
          const t: Thread = await (
            await request(
              "/tutor/threads",
              {
                exam_id: exam,
                title: question.slice(0, 70) || "Image question",
                mode,
              },
              controller.signal,
            )
          ).json();
          current = t.id;
          select(t.id);
          setThreads((prev) => [t, ...prev]);
        }
        const prompt = question || "Explain this problem";
        const upload = new FormData();
        upload.set("thread_id", current);
        upload.set("text", prompt);
        if (image) upload.set("file", file);
        const response = await request(
          image
            ? "/tutor/solve-image"
            : "/tutor/threads/" + current + "/stream",
          image
            ? upload
            : {
                text: prompt,
                mode,
                depth: data.get("depth"),
                use_documents: data.has("docs"),
              },
          controller.signal,
        );
        const answer = await readReply(response.body!, show);
        setHistory((prev) => [
          ...prev,
          {
            role: "user",
            content: (image ? "[Image attached] " : "") + prompt,
            citations: [],
          },
          answer,
        ]);
        form.reset();
        write("");
        if (mode === "voice" && window.speechSynthesis)
          window.speechSynthesis.speak(
            new SpeechSynthesisUtterance(answer.content),
          );
      } finally {
        abort.current = null;
        setSending(false);
        show(undefined);
      }
    });
  }
  return (
    <section>
      <h2>Ask your tutor</h2>
      <button
        disabled={busy}
        onClick={() =>
          run(async () => {
            const list: Thread[] = await (
              await request("/tutor/threads")
            ).json();
            setThreads(list.filter((t) => t.exam_id === exam));
          })
        }
      >
        Load conversations
      </button>
      <label>
        Conversation
        <select
          disabled={busy}
          value={id}
          onChange={(e) => {
            const key = e.target.value;
            run(async () => {
              const rows = key
                ? await (
                    await request("/tutor/threads/" + key + "/messages")
                  ).json()
                : [];
              select(key);
              setHistory(rows);
              write("");
              show(undefined);
            });
          }}
        >
          <option value="">New conversation</option>
          {threads.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      {[...history, ...(partial ? [partial] : [])].map((m, i) => (
        <article key={i}>
          <h3>{m.role === "user" ? "You" : "Aura"}</h3>
          {m.role === "assistant" &&
          m !== partial &&
          ["$$", "\\(", "```mermaid"].some((token) =>
            m.content.includes(token),
          ) ? (
            <Rich text={m.content} />
          ) : (
            <p>{m.content}</p>
          )}
          {m.citations.map((c) => (
            <details key={c.number}>
              <summary>
                Source [{c.number}] · page {c.page}
              </summary>
              {c.excerpt}
            </details>
          ))}
        </article>
      ))}
      <form onSubmit={send}>
        <fieldset disabled={busy}>
          <label>
            Mode
            <select value={mode} onChange={(e) => choose(e.target.value)}>
              {Object.entries(modes).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Explanation depth
            <select name="depth" defaultValue="exam">
              <option value="intuition">Intuition</option>
              <option value="exam">Exam standard</option>
              <option value="advanced">First principles</option>
            </select>
          </label>
          <label>
            Question
            <textarea
              value={text}
              maxLength={3000}
              onChange={(e) => write(e.target.value)}
              rows={4}
            />
          </label>
          {mode === "solve" ? (
            <label>
              Optional problem image · 4 MiB
              <input type="file" name="file" accept="image/png,image/jpeg" />
            </label>
          ) : (
            <label className="check">
              <input type="checkbox" name="docs" />
              Include matching private notes
            </label>
          )}
          {mode === "voice" && (
            <>
              <p>
                Your browser may send audio to its speech service for dictation.
              </p>
              <button type="button" onClick={dictate}>
                Dictate
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoice.current();
                  window.speechSynthesis?.cancel();
                  voiceFail("");
                }}
              >
                Stop audio
              </button>
              <p role="status">{voiceError}</p>
            </>
          )}
          <p>
            Questions, recent messages, selected images and any matching notes
            you include go to the configured AI provider. Check answers against
            your sources.
          </p>
          <button className="primary">Send question</button>
        </fieldset>
        {sending && !partial && <p role="status">Waiting for the tutor…</p>}
        {sending && (
          <button type="button" onClick={() => abort.current?.abort()}>
            Cancel
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}

import { expect, test } from "vitest";
import {
  bank,
  labels,
  searchPapers,
  type Paper,
  validateQuestions,
  type Practice,
} from "./library";
import { readPack } from "./import";
import archive from "./archive.json";
import tracks from "./tracks.json";
import questions from "./questions.json";

test("each practice track has worked questions and a valid answer", () => {
  for (const t of tracks)
    expect(
      bank.filter((q) => q.exams.includes(t.id)).length,
    ).toBeGreaterThanOrEqual(3);
  for (const q of bank) {
    expect(q.options[q.answer]).toBeTruthy();
    expect(new Set(q.options).size).toBe(q.options.length);
    expect(q.shortcut.length).toBeGreaterThan(15);
    expect(q.solution.length).toBeGreaterThan(15);
    if (q.source) expect(new URL(q.source.url).protocol).toBe("https:");
  }
});
test("archive URLs and page maps are internally consistent", () => {
  const papers: Paper[] = archive;
  expect(new Set(papers.map((p) => p.url)).size).toBe(papers.length);
  for (const p of papers) {
    if (
      !labels[p.exam] ||
      !p.title ||
      new URL(p.url).protocol !== "https:" ||
      (p.key && new URL(p.key).protocol !== "https:")
    )
      throw Error(p.url);
    if (p.pages) {
      expect(p.pages).toHaveLength(65);
      expect(
        p.pages.every((n, i) => n >= 1 && (!i || n >= p.pages![i - 1])),
      ).toBe(true);
    }
  }
  for (const track of tracks)
    expect(papers.some((p) => p.exam === track.id)).toBe(true);
  expect(searchPapers(papers, new URLSearchParams("kind=indexed")).total).toBe(
    papers.filter((p) => p.answers).length,
  );
  expect(
    searchPapers(papers, new URLSearchParams("kind=Memory-based&q=Career"))
      .total,
  ).toBeGreaterThan(0);
  expect(
    searchPapers(papers, new URLSearchParams("kind=practice&exam=sat")).total,
  ).toBeGreaterThan(0);
  const result = searchPapers(
    papers,
    new URLSearchParams("exam=gate&year=2025&q=CS-1"),
  );
  expect(result.rows[0].pages?.[2]).toBe(3);
  expect(
    searchPapers(papers, new URLSearchParams("exam=upsc")).rows,
  ).toHaveLength(15);
});
test("local papers reject duplicate numbers, unsafe links and invalid keys", () => {
  const question = {
    number: 1,
    stem: "1+1?",
    topic: "Addition",
    options: ["1", "2"],
    answer: 1,
    shortcut: "Double one",
    solution: "One pair is two.",
  };
  const data = {
    exam: "Test",
    paper: "A",
    year: 2022,
    url: "https://example.org",
    questions: [question],
  };
  expect(readPack(JSON.stringify(data)).items).toHaveLength(1);
  for (const invalid of [
    { url: "javascript:void(0)" },
    { questions: [question, question] },
    { questions: [{ ...question, answer: 2 }] },
  ])
    expect(() => readPack(JSON.stringify({ ...data, ...invalid }))).toThrow();
});

import { matches } from "./grade";
test("GATE scoring handles single, multiple and numerical keys", () => {
  expect(matches("MSQ B;D", "db")).toBe(true);
  expect(matches("MSQ B;D", "bbd")).toBe(false);
  expect(matches("MCQ A", "AB")).toBe(false);
  expect(matches("NAT -0.5 to 0.5", "0.5")).toBe(true);
  expect(matches("NAT -0.5 to 0.5", "")).toBe(false);
  expect(matches("NAT -0.5 to 0.5", "0.51")).toBe(false);
  expect(matches("NAT 1 to 3 OR 6 to 7", "6.5")).toBe(true);
  expect(matches("NAT 1 to 3 OR 6 to 7", "4")).toBe(false);
  expect(matches("MCQ B OR D", "D")).toBe(true);
  expect(matches("MCQ B OR D", "BD")).toBe(false);
  expect(matches("MSQ A;D OR C;D", "DC")).toBe(true);
  expect(matches("MSQ A;D OR C;D", "ACD")).toBe(false);
  expect(matches("NAT >= 6", "5.99")).toBe(false);
  expect(matches("NAT >= 6", "8")).toBe(true);
  expect(matches("MTA", "A")).toBe(false);
  for (const p of archive as Paper[]) {
    if (!p.answers) continue;
    expect(p.answers).toHaveLength(p.pages!.length);
    for (const k of p.answers)
      if (k && k !== "MTA")
        for (const accepted of k.slice(4).split(" OR ")) {
          expect(
            matches(k, accepted.replace(/^>= /, "").split(" to ")[0]),
          ).toBe(true);
        }
  }
});

import { example, methods } from "./mental";
test("all mental arithmetic examples give the advertised result", () => {
  methods.forEach((_, i) => {
    for (let step = 0; step < 19; step++) {
      const { prompt, value } = example(i, step);
      const numbers = prompt.match(/\d+/g)!.map(Number);
      const expected = prompt.includes("²")
        ? numbers[0] ** 2
        : (numbers[0] * numbers[1]) / (prompt.includes("%") ? 100 : 1);
      expect(value).toBe(expected);
    }
  });
});

function baseQuestion(overrides: Partial<Practice> = {}): Practice {
  return {
    id: "q-base",
    exams: ["sat"],
    topic: "Math",
    stem: "What is 2+2?",
    options: ["3", "4", "5", "6"],
    answer: 1,
    shortcut: "Two plus two is four.",
    solution: "2 + 2 = 4.",
    ...overrides,
  };
}

test("dataset integrity: all 30 questions, unique stable ids, valid options/answers, intact provenance", () => {
  expect(questions).toHaveLength(30);
  const ids = questions.map((q) => q.id);
  expect(new Set(ids).size).toBe(30);
  for (const q of questions) {
    expect(typeof q.id).toBe("string");
    expect(q.id.trim().length).toBeGreaterThan(0);
    expect(q.exams).toBeInstanceOf(Array);
    expect(q.exams.length).toBeGreaterThan(0);
    expect(typeof q.topic).toBe("string");
    expect(q.topic.trim().length).toBeGreaterThan(0);
    expect(typeof q.stem).toBe("string");
    expect(q.stem.trim().length).toBeGreaterThan(0);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options.map((o) => o.trim())).size).toBe(4);
    for (const o of q.options) expect(typeof o).toBe("string");
    expect(typeof q.answer).toBe("number");
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(q.answer).toBeLessThan(q.options.length);
    expect(q.shortcut.length).toBeGreaterThan(15);
    expect(q.solution.length).toBeGreaterThan(15);
  }
  const sourced = questions.filter((q) => q.source);
  expect(sourced.length).toBe(4);
  for (const q of sourced) {
    expect(q.source!.url).toMatch(/^https:/);
    expect(typeof q.source!.year).toBe("number");
    expect(typeof q.source!.paper).toBe("string");
    expect(typeof q.source!.number).toBe("number");
  }
});

test("validateQuestions fails loudly on a missing identifier", () => {
  expect(() =>
    validateQuestions([{ ...baseQuestion(), id: "" } as Practice]),
  ).toThrow(/missing stable id/);
  expect(() =>
    validateQuestions([{ ...baseQuestion(), id: undefined as unknown as string }]),
  ).toThrow(/missing stable id/);
});

test("validateQuestions fails loudly on duplicate identifiers", () => {
  const first = baseQuestion();
  expect(() => validateQuestions([first, { ...baseQuestion(), id: first.id }])).toThrow(
    /duplicate question id/i,
  );
  expect(() => validateQuestions([first, { ...baseQuestion(), id: "q-other" }])).not.toThrow();
});

import { expect, test } from "vitest";
import {
  bank,
  countries,
  labels,
  searchPapers,
  type Paper,
  validateQuestions,
  type Practice,
} from "./library";
import { readPack } from "./import";
import archive from "./papers";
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
      !countries[p.exam] ||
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

test("international archive keeps publisher keys and solutions separate", () => {
  for (const [country, exam] of [
    ["Europe · multiple hosts", "egmo"],
    ["New Zealand", "otago"],
    ["Japan", "mext"],
    ["Australia", "vce"],
    ["Canada", "bcc"],
    ["United Kingdom", "mat"],
    ["Brazil", "enem"],
    ["Brazil", "obm"],
    ["Türkiye", "tubitak"],
    ["South Africa", "samf"],
  ]) {
    const result = searchPapers(
      archive,
      new URLSearchParams({
        country,
        exam,
        year: country === "Australia" ? "2024" : "2025",
      }),
    );
    expect(result.total).toBeGreaterThan(0);
    expect(result.rows.every((p) => p.exam === exam)).toBe(true);
  }
  for (const p of archive.filter((p) => p.sourceUrl)) {
    expect(new URL(p.sourceUrl!).protocol).toBe("https:");
    if (p.exam === "nsc") {
      expect(p.translations?.[0].language).toBe("Afrikaans");
      for (const variant of [p, ...(p.translations ?? [])]) {
        expect(variant.memo).toBeTruthy();
        expect(variant.memo).not.toBe(variant.url);
        for (const link of [
          variant.url,
          variant.memo,
          variant.book,
          variant.insert,
        ]) {
          if (link)
            expect(new URL(link).origin).toBe("https://www.education.gov.za");
        }
      }
    } else if (p.exam === "tubitak" || p.exam === "obm" || p.exam === "samf") {
      for (const link of [
        p.url,
        p.key,
        p.solutionUrl,
        ...(p.translations ?? []).map((t) => t.url),
      ]) {
        if (link)
          expect(new URL(link).origin).toBe(new URL(p.sourceUrl!).origin);
      }
    } else if (p.exam === "egmo") {
      expect(p.translations?.length).toBeGreaterThan(0);
      for (const t of p.translations ?? []) {
        expect(t.url.split("paper-day")[0]).toBe(p.sourceUrl);
        expect(t.url.split("paper-day")[1][0]).toBe(p.title[4]);
      }
    } else if (p.exam === "aapt") {
      expect(new URL(p.key ?? p.solutionUrl!).host).toBe("www.aapt.org");
    } else if (p.exam === "vce") {
      expect(p.title).not.toMatch(/report|sample|answer/i);
      expect(p.url).toMatch(/^https:\/\/www\.vcaa\.vic\.edu\.au\//);
    } else if (p.exam === "mext") {
      const [year, category, subject] = p.url
        .split("/")
        .pop()!
        .slice(0, -4)
        .split("_");
      const key = p.key!.split("/").pop()!.split("_");
      expect(key.slice(0, 2)).toEqual([year, category]);
      expect(key.slice(2, -1)).toContain(subject);
    } else if (p.exam === "ino") {
      expect(p.key ?? p.solutionUrl).toContain(String(p.year));
      expect(p.url).toContain(String(p.year));
    } else if (p.exam === "enem") {
      if (p.key) expect(p.key).toContain(String(p.year));
    } else expect(new URL(p.solutionUrl!).host).toBe(new URL(p.url).host);
  }
});

test("paper filters distinguish key links from solution documents", () => {
  for (const [kind, field] of [
    ["key", "key"],
    ["solutions", "solutionUrl"],
    ["memo", "memo"],
  ] as const) {
    const result = searchPapers(archive, new URLSearchParams({ kind }));
    expect(result.total).toBe(archive.filter((p) => p[field]).length);
    expect(result.rows.every((p) => p[field])).toBe(true);
  }
});

test("US practice filter excludes administered physics papers", () => {
  const rows = searchPapers(
    archive,
    new URLSearchParams({ country: "United States", kind: "practice" }),
  ).rows;
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((p) => p.exam === "sat")).toBe(true);
  const results = searchPapers(
    archive,
    new URLSearchParams({ exam: "egmo", year: "2025", q: "French" }),
  );
  expect(results.total).toBe(2);
});

test("Brazil includes both olympiad and entrance exam papers", () => {
  const brazil = searchPapers(
    archive,
    new URLSearchParams({ country: "Brazil" }),
  );
  expect(brazil.total).toBe(
    archive.filter((p) => ["obm", "enem"].includes(p.exam)).length,
  );
  expect(
    searchPapers(
      archive,
      new URLSearchParams({ country: "Brazil", exam: "samf" }),
    ).total,
  ).toBe(0);
});

test("paper searches accept unaccented names and Turkish dotted letters", () => {
  for (const [q, exam] of [
    ["tubitak fizik", "tubitak"],
    ["olimpiada brasileira", "obm"],
  ]) {
    const result = searchPapers(archive, new URLSearchParams({ q }));
    expect(result.total).toBeGreaterThan(0);
    expect(result.rows.every((p) => p.exam === exam)).toBe(true);
  }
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

test("dataset integrity: all 38 questions, unique stable ids, valid options/answers, intact provenance", () => {
  expect(questions).toHaveLength(38);
  const ids = questions.map((q) => q.id);
  expect(new Set(ids).size).toBe(38);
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
  expect(sourced.length).toBe(12);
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

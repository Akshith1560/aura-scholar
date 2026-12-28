import tracks from "./tracks.json";
import questions from "./questions.json";
import ecet from "../practice.json";
import syllabus from "../syllabus.json";
export type Practice = {
  id: string;
  exams: string[];
  topic: string;
  stem: string;
  options: string[];
  answer: number;
  shortcut: string;
  solution: string;
  source?: { paper: string; year: number; number: number; url: string };
};
/**
 * Fail loudly if any question is missing a stable id or if ids collide.
 * Question progress is keyed by id, so a missing or duplicate id would
 * silently corrupt mastery records. Throw at load time instead.
 */
export function validateQuestions(qs: Practice[]): void {
  const seen = new Set<string>();
  for (const q of qs) {
    if (!q.id || typeof q.id !== "string" || q.id.trim().length === 0)
      throw Error("Question missing stable id: " + JSON.stringify(q));
    if (seen.has(q.id)) throw Error("Duplicate question id: " + q.id);
    seen.add(q.id);
  }
}
validateQuestions(questions);
export const bank: Practice[] = [
  ...questions,
  ...ecet.map((q) => ({
    ...q,
    id: "ecet-" + q.section + "-" + q.number,
    exams: ["ecet"],
    topic: q.section,
    source: {
      year: 2025,
      paper: q.section,
      number: q.number,
      url: syllabus.papers[
        (["Mathematics", "Physics", "Chemistry"].includes(q.section)
          ? "Chemical"
          : q.section) as keyof typeof syllabus.papers
      ],
    },
  })),
];
// Stable id -> question lookup. Progress references ids, never array indexes,
// so reordering the question bank can never corrupt saved progress.
export const byId: Map<string, Practice> = new Map(
  bank.map((q) => [q.id, q]),
);
export function getById(id: string): Practice | undefined {
  return byId.get(id);
}
export const archiveOnly: Record<string, string> = {
  cds: "Combined Defence Services",
  ese: "Engineering Services",
  capf: "CAPF",
  geo: "Combined Geo-Scientist",
  cms: "Combined Medical Services",
  ifs: "Indian Forest Service",
  ies: "Indian Economic Service",
};
export type Paper = {
  exam: string;
  year: number;
  title: string;
  url: string;
  key?: string;
  publisher?: string;
  material?: string;
  pages?: number[];
  answers?: (string | null)[];
};
export function searchPapers(papers: Paper[], params: URLSearchParams) {
  const exam = params.get("exam"),
    year = params.get("year");
  const kind = params.get("kind");
  const words = (params.get("q") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 100)
    .split(/\s+/)
    .slice(0, 8);
  const found = papers.filter(
    (p) =>
      (!exam || p.exam === exam) &&
      (!year || String(p.year) === year) &&
      (!kind ||
        (kind === "indexed"
          ? !!p.answers
          : kind === "practice"
            ? p.material === "Similar practice" || p.exam === "sat"
            : kind === p.material)) &&
      words.every((w) =>
        [labels[p.exam], p.title, p.material, p.publisher]
          .join(" ")
          .toLowerCase()
          .includes(w),
      ),
  );
  const offset = Math.max(0, parseInt(params.get("offset") ?? "0", 10) || 0);
  return { total: found.length, rows: found.slice(offset, offset + 15) };
}
export const labels: Record<string, string> = Object.fromEntries([
  ...tracks.map((t) => [t.id, t.name]),
  ...Object.entries(archiveOnly),
]);

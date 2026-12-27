import tracks from "./tracks.json";
import questions from "./questions.json";
import ecet from "../practice.json";
import syllabus from "../syllabus.json";
export type Practice = {
  exams: string[];
  topic: string;
  stem: string;
  options: string[];
  answer: number;
  shortcut: string;
  solution: string;
  source?: { paper: string; year: number; number: number; url: string };
};
export const bank: Practice[] = [
  ...questions,
  ...ecet.map((q) => ({
    ...q,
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
export const archiveOnly: Record<string, string> = {
  cds: "Combined Defence Services",
  ese: "Engineering Services",
  capf: "CAPF",
  geo: "Combined Geo-Scientist",
  cms: "Combined Medical Services",
  ifs: "Indian Forest Service",
  ies: "Indian Economic Service",
};
export const labels: Record<string, string> = Object.fromEntries([
  ...tracks.map((t) => [t.id, t.name]),
  ...Object.entries(archiveOnly),
]);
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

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
  source?: {
    paper: string;
    year: number;
    number: number;
    part?: string;
    url: string;
  };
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
  enem: "ENEM · Exame Nacional do Ensino Médio",
  mat: "Oxford MAT",
  obm: "OBM · Olimpíada Brasileira de Matemática",
  samf: "SAMF · Kangaroo Mathematics",
  tubitak: "TÜBİTAK · Science Olympiads",
  aapt: "US Physics Team · F=ma and USAPhO",
  egmo: "European Girls’ Mathematical Olympiad (EGMO)",
  ino: "Indian National Olympiads",
  vce: "VCE · Victorian Certificate of Education",
  mext: "MEXT · Japanese Government Scholarships",
  bcc: "Beaver Computing Challenge",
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
type Resources = { memo?: string; book?: string; insert?: string };
export type Paper = Resources & {
  exam: string;
  year: number;
  title: string;
  url: string;
  key?: string;
  solutionUrl?: string;
  sourceUrl?: string;
  notice?: string;
  translations?: (Resources & { language: string; url: string })[];
  publisher?: string;
  material?: string;
  pages?: number[];
  answers?: (string | null)[];
};
export const countries: Record<string, string> = {
  ...Object.fromEntries(
    "ssc gate rrb neet nda tg ap upsc jee advanced cat bank ecet cds ese capf geo cms ifs ies"
      .split(" ")
      .map((id) => [id, "India"]),
  ),
  obm: "Brazil",
  nsc: "South Africa",
  samf: "South Africa",
  tubitak: "Türkiye",
  enem: "Brazil",
  mat: "United Kingdom",
  bcc: "Canada",
  mext: "Japan",
  vce: "Australia",
  ino: "India",
  otago: "New Zealand",
  sat: "United States",
  aapt: "United States",
  egmo: "Europe · multiple hosts",
};
function searchText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i");
}

export function searchPapers(papers: Paper[], params: URLSearchParams) {
  const exam = params.get("exam"),
    year = params.get("year");
  const country = params.get("country");
  const kind = params.get("kind");
  const words = searchText(params.get("q") ?? "")
    .trim()
    .slice(0, 100)
    .split(/\s+/)
    .slice(0, 8);
  const found = papers.filter(
    (p) =>
      (!country || countries[p.exam] === country) &&
      (!exam || p.exam === exam) &&
      (!year || String(p.year) === year) &&
      matchesKind(p, kind) &&
      matchesWords(p, words),
  );
  const offset = Math.max(0, parseInt(params.get("offset") ?? "0", 10) || 0);
  return { total: found.length, rows: found.slice(offset, offset + 15) };
}
function matchesWords(p: Paper, words: string[]) {
  if (!words[0]) return true;
  const text = searchText(
    [
      countries[p.exam],
      labels[p.exam],
      p.title,
      p.material,
      p.publisher,
      p.translations &&
        ["English", ...p.translations.map((t) => t.language)].join(" "),
    ].join(" "),
  );
  return words.every((w) => text.includes(w));
}

function matchesKind(p: Paper, kind: string | null) {
  switch (kind) {
    case null:
    case "":
      return true;
    case "indexed":
      return !!p.answers;
    case "key":
      return !!p.key;
    case "memo":
      return !!p.memo;
    case "solutions":
      return !!p.solutionUrl;
    case "practice":
      return p.material === "Similar practice" || p.exam === "sat";
    default:
      return kind === p.material;
  }
}

import { env } from "../../lib/env";
import papers from "../../lib/exams/archive.json";
import Library from "./library";
import "./exams.css";

export const metadata = {
  title: "Exam library · Aura Scholar",
  description:
    "Study shortcuts, original drills and links to past papers for entrance and competitive exams.",
};
export default function Page() {
  const years = [...new Set(papers.map((p) => p.year))]
    .filter(Boolean)
    .sort((a, b) => b - a);
  const indexed = papers.reduce((n, p) => n + (p.pages?.length ?? 0), 0);
  return (
    <Library
      api={env.demo === "true" ? undefined : env.api}
      years={years}
      indexed={indexed}
      total={papers.length}
    />
  );
}

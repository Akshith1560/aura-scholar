import { Catalogue } from "../catalogue";
import { branches } from "../catalogue-options";
import { env } from "../../lib/env";
import Link from "next/link";
import "../studio/studio.css";
export default async function Syllabus({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const { branch } = await searchParams;
  const selected = branches.find((b) => b === branch) ?? "ECE";
  return (
    <main className="studio">
      <Link href="/">← Study planner</Link>
      <h1>Explore the syllabus</h1>
      <nav className="study-nav">
        {branches.map((b) => (
          <Link
            key={b}
            href={"/syllabus?branch=" + b}
            aria-current={b === selected ? "page" : undefined}
          >
            {b}
          </Link>
        ))}
      </nav>
      <Catalogue key={selected} branch={selected} config={env} />
      <Link href={"/practice?branch=" + selected}>Practice this branch →</Link>
    </main>
  );
}

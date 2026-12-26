import Link from "next/link";
import { branches } from "../catalogue-options";
import { Focus } from "./focus";
import "../studio/studio.css";
export default async function Schedule({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string; target?: string; minutes?: string }>;
}) {
  const { branch, target, minutes } = await searchParams;
  const selected = branches.find((b) => b === branch) ?? "ECE";
  const value = Number(minutes);
  const budget =
    Number.isInteger(value) && value >= 24 && value <= 240 && value % 8 === 0
      ? value
      : 120;
  const days =
    target && /^\d{4}-\d\d-\d\d$/.test(target)
      ? Math.ceil((Date.parse(target + "T23:59:59Z") - Date.now()) / 86400000)
      : 0;
  return (
    <main className="studio">
      <Link href="/">← Study planner</Link>
      <small>
        {selected} · {budget} MINUTES
      </small>
      <h1>Today’s focus</h1>
      {days > 0 && (
        <p>
          {days} study days through {target} ·{" "}
          {Math.floor((days * budget) / 60)} hours available
        </p>
      )}
      <Focus key={selected + budget} branch={selected} minutes={budget} />
      <Link href="/onboarding">Change schedule</Link>
      <Link href={"/practice?branch=" + selected}>
        Take a diagnostic drill →
      </Link>
    </main>
  );
}

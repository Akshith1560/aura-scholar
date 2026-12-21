import Link from "next/link";
import { env } from "../../lib/env";
import { Studio } from "./workspace";
import "./studio.css";

export const metadata = { title: "Study studio · Aura Scholar" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>;
}) {
  const branch = (await searchParams).branch;
  return (
    <main className="studio">
      <nav>
        <Link href="/">← Study planner</Link>
      </nav>
      <Studio
        branch={typeof branch === "string" ? branch : "ECE"}
        api={env.demo === "true" ? undefined : env.api}
      />
    </main>
  );
}

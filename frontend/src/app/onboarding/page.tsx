import { studyDate } from "../../lib/calendar";
import { connection } from "next/server";
import Link from "next/link";
import { branches } from "../catalogue-options";
import "../studio/studio.css";
export default async function Setup() {
  await connection();
  return (
    <main className="studio">
      <Link href="/">← Study planner</Link>
      <h1>Set up your week</h1>
      <section>
        <form action="/planner">
          <label>
            Diploma branch
            <select name="branch" defaultValue="ECE">
              {branches.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            Target date
            <input
              type="date"
              name="target"
              required
              min={studyDate()}
            />
          </label>
          <label>
            Daily minutes
            <input
              type="number"
              min="24"
              max="240"
              step="8"
              defaultValue="120"
              name="minutes"
              required
            />
          </label>
          <button className="primary">Build schedule</button>
        </form>
      </section>
    </main>
  );
}

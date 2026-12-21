import { env } from "../lib/env";
import { Planner } from "./planner";

export default function Home() {
  return <Planner config={env} />;
}

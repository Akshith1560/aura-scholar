import { env } from "../lib/env";
import { Planner } from "./planner";
import { MetaHero } from "../components/meta/meta-hero";

export default function Home() {
  return (
    <>
      <MetaHero />
      <Planner config={env} />
    </>
  );
}

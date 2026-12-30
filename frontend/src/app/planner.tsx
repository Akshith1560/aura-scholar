"use client";
import { Diagram } from "../components/spatial/diagram";
import {
  GlassEffectContainer,
  LiquidGlassSurface,
  SvgRefractionDefs,
} from "../components/glass/surface";
import { Preferences } from "./preferences";
import { Catalogue, branches } from "./catalogue";
import type { env } from "../lib/env";
import { allocate, marks } from "../plan";
import { useState } from "react";
import {
  Orbit,
  Clock3,
  ListChecks,
  Target,
  Cpu,
  Sigma,
  Atom,
  FlaskConical,
  Download,
} from "lucide-react";

export function Planner({ config }: { config: typeof env }) {
  const [branch, setBranch] = useState<(typeof branches)[number]>("ECE");
  const [minutes, setMinutes] = useState(120);
  const sections = [
    {
      name: branch + " Engineering",
      marks: marks[0],
      color: "var(--tone-0)",
      Icon: Cpu,
    },
    {
      name: "Mathematics",
      marks: marks[1],
      color: "var(--tone-1)",
      Icon: Sigma,
    },
    { name: "Physics", marks: marks[2], color: "var(--tone-2)", Icon: Atom },
    {
      name: "Chemistry",
      marks: marks[3],
      color: "var(--tone-3)",
      Icon: FlaskConical,
    },
  ];
  const times = allocate(minutes);
  const plan = sections.map((s, i) => ({ ...s, time: times[i] }));
  const file = [
    "TG ECET · " + branch + " · " + minutes + " min",
    ...plan.map((s) => s.name + " - " + s.time + " min"),
  ].join("\n");
  return (
    <main className="meta-page">
      <SvgRefractionDefs />
      <LiquidGlassSurface>
        <Orbit size={32} color="var(--tone-4)" />
        <span className="brand">{config.name}</span>
        <GlassEffectContainer>
          <select
            aria-label="Diploma branch"
            value={branch}
            onChange={(e) => setBranch(branches[e.target.selectedIndex])}
          >
            {branches.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <Preferences />
        </GlassEffectContainer>
      </LiquidGlassSurface>
      <small>DIPLOMA ENGINEERING</small>
      <h1>
        TG ECET <span>study planner</span>
      </h1>
      <div className="facts">
        <ListChecks />
        200 questions
        <Clock3 />
        180 minutes
        <Target />
        200 marks
      </div>
      <div className="grid gap-5 md:grid-cols-[2fr_3fr]">
        <section>
          <h2>Exam breakdown</h2>
          <Diagram>
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(" +
                  sections
                    .map(
                      (s, i) => s.color + " 0 " + [50, 75, 87.5, 100][i] + "%",
                    )
                    .join(",") +
                  ")",
              }}
            >
              <div>
                <strong>200</strong>marks
              </div>
            </div>
          </Diagram>
          {sections.map((s) => (
            <p key={s.name}>
              <i style={{ background: s.color }} />
              {s.name}
              <b>{s.marks / 2}%</b>
            </p>
          ))}
        </section>
        <section>
          <h2>Today&apos;s study plan</h2>
          <p>Split your time by exam weight.</p>
          <label htmlFor="time">
            Study time<b>{minutes} min</b>
          </label>
          <div className="time-stepper">
            <button type="button" aria-label="Subtract 8 minutes" disabled={minutes <= 24}
              onClick={() => setMinutes(t => Math.max(24, t - 8))}>−</button>
          <input
            id="time"
            type="range"
            min="24"
            max="240"
            step="8"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
            <button type="button" aria-label="Add 8 minutes" disabled={minutes >= 240}
              onClick={() => setMinutes(t => Math.min(240, t + 8))}>+</button>
          </div>
          <div className="study-ribbon" aria-hidden="true">
            {plan.map(({ name, time, color }) => (
              <span key={name} title={name + " · " + time + " min"}
                style={{ flexGrow: time, backgroundColor: color }} />
            ))}
          </div>
          {plan.map(({ name, color, Icon, time }) => (
            <p className="row" key={name}>
              <Icon color={color} />
              {name}
              <b>{time} min</b>
            </p>
          ))}
          <a
            className="studio-link meta-button meta-button--primary"
            download={"TG-ECET-" + branch + ".txt"}
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(file)}
          >
            <Download size={18} />
            Download plan
          </a>
        </section>
      </div>
      <a
        className="studio-link"
        href={"/studio?branch=" + encodeURIComponent(branch)}
      >
        {config.demo === "true"
          ? "Practice four past-paper questions"
          : "Open tutor and private library"}{" "}
        
      </a>
      <Catalogue config={config} key={branch} branch={branch} />
      <footer>
        54 seconds per question on average · +1 for each correct answer · No
        negative marking
      </footer>
    </main>
  );
}

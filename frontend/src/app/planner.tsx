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
  ArrowRight,
  BookOpenCheck,
  Sparkles,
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
    ...plan.map((s) => s.name + " — " + s.time + " min"),
  ].join("\n");
  return (
    <main className="app-shell">
      <SvgRefractionDefs />
      <LiquidGlassSurface>
        <a className="brand" href="#top" aria-label={config.name + " home"}>
          <span className="brand-mark"><Orbit size={22} aria-hidden="true" /></span>
          <span>{config.name}</span>
        </a>
        <nav className="primary-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#planner">Planner</a>
          <a className="nav-link" href="#syllabus">Syllabus</a>
          <a className="nav-link" href={"/studio?branch=" + encodeURIComponent(branch)}>Study studio</a>
        </nav>
        <GlassEffectContainer>
          <label className="branch-control">
            <span className="sr-only">Diploma branch</span>
            <select
              aria-label="Diploma branch"
              value={branch}
              onChange={(e) => setBranch(branches[e.target.selectedIndex])}
            >
              {branches.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <Preferences />
        </GlassEffectContainer>
      </LiquidGlassSurface>

      <div id="top" className="hero-wrap">
        <section className="hero-band" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={15} /> TG ECET · DIPLOMA ENGINEERING</span>
            <h1 id="hero-title">A clearer way to prepare for <span>TG ECET.</span></h1>
            <p className="hero-description">
              Turn your study time into a focused plan. Start with exam weight,
              choose your branch, and make every session count.
            </p>
            <div className="hero-actions">
              <a className="button-secondary" href="/exams">Explore all exams <ArrowRight size={17} /></a>
              <a className="button-primary" href="#planner">Build your study plan <ArrowRight size={17} /></a>
              <a className="button-secondary" href={"/studio?branch=" + encodeURIComponent(branch)}>Try a practice set</a>
            </div>
            <div className="hero-trust"><span className="trust-dot" /> Free to use <span className="trust-separator">·</span> Your plan runs in your browser</div>
          </div>
          <div className="hero-preview" aria-label="Study plan preview">
            <div className="preview-topline"><span className="preview-label">YOUR SESSION</span><span className="preview-live"><i /> READY TO PLAN</span></div>
            <div className="preview-time"><strong>{minutes}</strong><span>minutes<br />of focused study</span></div>
            <div className="preview-progress" aria-hidden="true"><span style={{ width: `${Math.min(minutes / 2.4, 100)}%` }} /></div>
            <div className="preview-subjects">
              {plan.map(({ name, color, Icon, time }) => (
                <div className="preview-subject" key={name}>
                  <span className="preview-subject-icon" style={{ color }}><Icon size={17} /></span>
                  <span>{name}</span><strong>{time}m</strong>
                </div>
              ))}
            </div>
            <div className="preview-foot"><Clock3 size={15} /> Balanced around TG ECET section marks</div>
          </div>
          <div className="hero-orb hero-orb-one" aria-hidden="true" />
          <div className="hero-orb hero-orb-two" aria-hidden="true" />
        </section>
      </div>

      <section className="quick-facts" aria-label="Exam at a glance">
        <div className="fact-item"><span className="fact-icon"><ListChecks size={18} /></span><span><strong>200</strong><small>questions</small></span></div>
        <div className="fact-item"><span className="fact-icon"><Clock3 size={18} /></span><span><strong>180</strong><small>minutes</small></span></div>
        <div className="fact-item"><span className="fact-icon"><Target size={18} /></span><span><strong>200</strong><small>total marks</small></span></div>
        <p>Everything you need to shape a smarter study session.</p>
      </section>

      <section id="planner" className="planner-section" aria-labelledby="planner-title">
        <div className="section-intro">
          <div><span className="section-kicker">YOUR NEXT SESSION</span><h2 id="planner-title">A plan that fits your time.</h2></div>
          <p>Adjust your study budget. We’ll divide it across subjects based on their share of the exam.</p>
        </div>
        <div className="dashboard-grid">
          <section className="planner-card breakdown-card">
            <div className="card-heading"><div><span className="card-kicker">AT A GLANCE</span><h3>Exam breakdown</h3></div><span className="card-badge">{branch} stream</span></div>
            <Diagram>
              <div
                className="ring"
                role="img"
                aria-label="Exam marks distribution across engineering, mathematics, physics and chemistry"
                style={{
                  background:
                    "conic-gradient(" +
                    sections
                      .map(
                        (s, i) => s.color + " " + [0, 50, 75, 87.5][i] + "% " + [50, 75, 87.5, 100][i] + "%",
                      )
                      .join(","),
                }}
              >
                <div><strong>200</strong><span>total marks</span></div>
              </div>
            </Diagram>
            <div className="legend-list">
              {sections.map((s) => (
                <div className="legend-row" key={s.name}>
                  <span className="legend-name"><i style={{ background: s.color }} />{s.name}</span>
                  <span className="legend-value">{s.marks / 2}% <small>{s.marks} marks</small></span>
                </div>
              ))}
            </div>
          </section>
          <section className="planner-card session-card">
            <div className="card-heading"><div><span className="card-kicker">PERSONALIZED FOR YOU</span><h3>Today’s study plan</h3></div><span className="session-icon"><BookOpenCheck size={20} /></span></div>
            <p className="card-description">Put in the time you have. Your session updates instantly.</p>
            <label className="time-label" htmlFor="time"><span>Study time</span><strong>{minutes} min</strong></label>
            <input
              id="time"
              type="range"
              min="24"
              max="240"
              step="8"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
            <div className="range-labels"><span>24 min</span><span>240 min</span></div>
            <div className="plan-rows">
              {plan.map(({ name, color, Icon, time }) => (
                <div className="plan-row" key={name}>
                  <span className="plan-subject-icon" style={{ color, background: `color-mix(in srgb, ${color} 12%, white)` }}><Icon size={17} /></span>
                  <span className="plan-subject-name">{name}</span>
                  <strong>{time} min</strong>
                </div>
              ))}
            </div>
            <a className="button-primary download-button" download={"TG-ECET-" + branch + ".txt"} href={"data:text/plain;charset=utf-8," + encodeURIComponent(file)}>
              <Download size={17} /> Download plan
            </a>
            <p className="local-note">No account needed. Your plan is generated on this device.</p>
          </section>
        </div>
      </section>

      <a className="studio-banner" href={"/studio?branch=" + encodeURIComponent(branch)}>
        <span className="studio-banner-icon"><BookOpenCheck size={24} /></span>
        <span className="studio-banner-copy"><strong>{config.demo === "true" ? "Ready to put your knowledge to the test?" : "Your personal study space is ready."}</strong><small>{config.demo === "true" ? "Practice four adapted past-paper questions with explanations." : "Open your tutor, conversations and private library."}</small></span>
        <span className="studio-banner-action">{config.demo === "true" ? "Start practicing" : "Open study studio"}<ArrowRight size={17} /></span>
      </a>

      <div id="syllabus" className="catalogue-anchor">
        <div className="section-intro catalogue-intro"><div><span className="section-kicker">KNOW WHAT TO STUDY</span><h2>Explore your syllabus.</h2></div><p>Browse the units and topics in the 2026 TG ECET syllabus for your chosen branch.</p></div>
        <Catalogue config={config} key={branch} branch={branch} />
      </div>

      <footer className="site-footer">
        <div className="footer-main">
          <a className="brand footer-brand" href="#top"><span className="brand-mark"><Orbit size={20} aria-hidden="true" /></span><span>{config.name}</span></a>
          <p>Make your next study session count.</p>
          <nav aria-label="Footer navigation"><a href="#planner">Study planner</a><a href="#syllabus">Syllabus</a><a href={"/studio?branch=" + encodeURIComponent(branch)}>Study studio</a></nav>
        </div>
        <div className="footer-bottom"><span>Made for TG ECET diploma students.</span><span>54 seconds per question · +1 for each correct answer · No negative marking</span></div>
      </footer>
    </main>
  );
}

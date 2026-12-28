import { expect, test } from "vitest";
import { bank } from "./library";
import {
  emptyProgress,
  getAnswer,
  migrateProgress,
  score,
  setAnswer,
  validateProgress,
} from "./progress";

function practiceQuestion(id: string, answer = 0): typeof bank[number] {
  return {
    id,
    exams: ["sat"],
    topic: "Math",
    stem: "Question " + id,
    options: ["zero", "one", "two", "three"],
    answer,
    shortcut: "A short method for " + id,
    solution: "The solution for " + id,
  };
}

test("empty progress starts with no answers", () => {
  expect(emptyProgress()).toEqual({});
});

test("answers are stored and read by stable id, never position", () => {
  const progress = setAnswer(setAnswer(emptyProgress(), "q-first", 2), "q-last", 0);
  expect(getAnswer(progress, "q-first")).toBe(2);
  expect(getAnswer(progress, "q-last")).toBe(0);
  expect(getAnswer(progress, "q-missing")).toBeUndefined();
});

test("scoring is keyed by id and survives question reordering", () => {
  const first = practiceQuestion("q-first", 0);
  const last = practiceQuestion("q-last", 1);
  const ordered = [first, last];
  const reversed = [last, first];
  const progress = setAnswer(setAnswer(emptyProgress(), "q-first", 0), "q-last", 1);
  expect(score(progress, ordered)).toEqual({ answered: 2, correct: 2, total: 2 });
  expect(score(progress, reversed)).toEqual({ answered: 2, correct: 2, total: 2 });
  // Reordering must not move an answer onto the wrong question.
  const mixed = setAnswer(emptyProgress(), "q-first", 1);
  expect(score(mixed, ordered).correct).toBe(0);
  expect(score(mixed, reversed).correct).toBe(0);
});

test("migration converts legacy index-based progress to id-keyed progress", () => {
  const questions = [practiceQuestion("q1", 0), practiceQuestion("q2", 1)];
  // Legacy payload: position 0 chose option 2, position 1 chose option 0.
  const migrated = migrateProgress([2, 0] as unknown as number[], questions);
  expect(getAnswer(migrated, "q1")).toBe(2);
  expect(getAnswer(migrated, "q2")).toBe(0);
  expect(score(migrated, questions).correct).toBe(0);
});

test("migration tolerates a shrunken or reordered legacy bank", () => {
  const questions = [practiceQuestion("q1", 0), practiceQuestion("q2", 1)];
  // Legacy index 2 referred to a question that no longer exists; it is skipped.
  const migrated = migrateProgress([0, 1, 5] as unknown as number[], questions);
  expect(getAnswer(migrated, "q1")).toBe(0);
  expect(getAnswer(migrated, "q2")).toBe(1);
  expect(getAnswer(migrated, "q3")).toBeUndefined();
});

test("migration accepts id-keyed progress and rejects unknown ids", () => {
  const questions = [practiceQuestion("q1", 0)];
  expect(migrateProgress({ q1: 2 }, questions)).toEqual({ q1: 2 });
  expect(() => migrateProgress({ nope: 1 } as Record<string, number>, questions)).toThrow(
    /unknown question id/,
  );
  expect(() => validateProgress({ nope: 1 } as Record<string, number>, questions)).toThrow(
    /unknown question id/,
  );
});

test("null and undefined legacy progress yield empty progress", () => {
  const questions = [practiceQuestion("q1", 0)];
  expect(migrateProgress(null, questions)).toEqual({});
  expect(migrateProgress(undefined, questions)).toEqual({});
});

test("existing learning workflow completes and resets by stable id", () => {
  const q1 = practiceQuestion("wf-1", 1);
  const q2 = practiceQuestion("wf-2", 0);
  const questions = [q1, q2];
  let progress = emptyProgress();
  progress = setAnswer(progress, "wf-1", 1);
  progress = setAnswer(progress, "wf-2", 0);
  expect(score(progress, questions).correct).toBe(2);
  expect(score(progress, questions).answered).toBe(2);
  progress = emptyProgress();
  expect(score(progress, questions).correct).toBe(0);
});

test("real exam bank loads with unique ids and scores a practice set", () => {
  const ids = bank.map((q) => q.id);
  expect(new Set(ids).size).toBe(ids.length);
  const sat = bank.filter((q) => q.exams.includes("sat"));
  expect(sat.length).toBeGreaterThan(0);
  const progress = sat.reduce(
    (acc, q) => setAnswer(acc, q.id, q.answer),
    emptyProgress() as Record<string, number>,
  );
  expect(score(progress, sat).correct).toBe(sat.length);
});

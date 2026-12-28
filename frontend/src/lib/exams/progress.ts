import type { Practice } from "./library";

/**
 * Progress references questions by stable id, never by array index.
 *
 * Legacy progress was stored as a positional array (`number[]`) where the
 * index matched the question's position in the bank. That corrupts mastery as
 * soon as questions are added, removed, or reordered. This module keys every
 * reference by `question.id` and migrates legacy index-based payloads safely.
 */
export type ProgressRef = Record<string, number>;

/** Empty, id-keyed progress map. */
export function emptyProgress(): ProgressRef {
  return {};
}

/** Record the user's selected option index for a question id. */
export function setAnswer(
  progress: ProgressRef,
  id: string,
  optionIndex: number,
): ProgressRef {
  return { ...progress, [id]: optionIndex };
}

/** Retrieve the selected option index for a question id, if any. */
export function getAnswer(progress: ProgressRef, id: string): number | undefined {
  return progress[id];
}

/** Score a completed attempt against the question bank, keyed by id. */
export function score(progress: ProgressRef, questions: Practice[]) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  let answered = 0;
  let correct = 0;
  for (const [id, optionIndex] of Object.entries(progress)) {
    const q = byId.get(id);
    if (!q) continue;
    answered += 1;
    if (optionIndex === q.answer) correct += 1;
  }
  return { answered, correct, total: questions.length };
}

/**
 * Backward-compatible migration for legacy progress references.
 *
 * Accepts:
 * - `null`/`undefined`          -> empty progress
 * - `number[]` (legacy index-based) -> maps each position to that question's
 *   stable id, skipping positions that no longer exist
 * - `Record<string, number>` (id-keyed) -> validated and returned as-is
 *
 * Throws loudly if an id-keyed reference points at a question id that no
 * longer exists in the bank.
 */
export function migrateProgress(
  legacy: ProgressRef | number[] | null | undefined,
  questions: Practice[],
): ProgressRef {
  const validIds = new Set(questions.map((q) => q.id));
  if (!legacy) return {};
  if (Array.isArray(legacy)) {
    const migrated: ProgressRef = {};
    legacy.forEach((optionIndex, index) => {
      const q = questions[index];
      if (q) migrated[q.id] = optionIndex;
    });
    return migrated;
  }
  const cleaned: ProgressRef = {};
  for (const [id, optionIndex] of Object.entries(legacy)) {
    if (!validIds.has(id))
      throw Error(
        "Legacy progress references unknown question id: " + JSON.stringify(id),
      );
    cleaned[id] = optionIndex;
  }
  return cleaned;
}

/** Fail loudly if any progress reference targets a question id not in the bank. */
export function validateProgress(
  progress: ProgressRef,
  questions: Practice[],
): void {
  const validIds = new Set(questions.map((q) => q.id));
  for (const id of Object.keys(progress)) {
    if (!validIds.has(id))
      throw Error("Progress references unknown question id: " + id);
  }
}

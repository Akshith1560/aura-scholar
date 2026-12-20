import { test } from "node:test";
import assert from "node:assert/strict";
import { allocate } from "./src/plan.ts";

test("every study budget preserves whole minutes and the exam split", () => {
  for (let minutes = 24; minutes <= 240; minutes += 8) {
    const times = allocate(minutes);
    assert.ok(times.every(Number.isInteger));
    assert.equal(times.reduce((a, b) => a + b), minutes);
    assert.deepEqual(times, [minutes / 2, minutes / 4, minutes / 8, minutes / 8]);
  }
});

import { expect, test } from "vitest";
import { daysThrough, studyDate } from "./calendar";

test("study dates include the target day in India", () => {
  const date = studyDate(new Date("2026-12-31T19:00:00Z"));
  expect(date).toBe("2027-01-01");
  expect(daysThrough(date, date)).toBe(1);
  expect(daysThrough("2027-01-07", date)).toBe(7);
  expect(daysThrough("2026-12-31", date)).toBe(0);
  expect(daysThrough("2027-02-30", date)).toBe(0);
  expect(daysThrough("2027-01-07", "2027-02-30")).toBe(0);
  expect(studyDate(new Date("2026-12-31T18:29:59Z"))).toBe("2026-12-31");
  expect(studyDate(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
});

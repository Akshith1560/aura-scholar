const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 86_400_000;

function parseCalendarDay(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  if (!Number.isFinite(utc)) return null;
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

/** Return the current YYYY-MM-DD calendar date in Asia/Kolkata (UTC+05:30). */
export function studyDate(now = new Date()): string {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const year = String(ist.getUTCFullYear()).padStart(4, "0");
  const month = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const day = String(ist.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Inclusive count of calendar days from `today` through `target` (0 if invalid or past). */
export function daysThrough(target: string, today: string): number {
  const end = parseCalendarDay(target);
  const start = parseCalendarDay(today);
  if (end === null || start === null) return 0;
  return Math.max(0, 1 + Math.round((end - start) / DAY_MS));
}

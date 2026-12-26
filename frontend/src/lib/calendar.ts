export function studyDate(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
  }).format(now);
}

export function daysThrough(target: string, today: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(target)) return 0;
  const end = Date.parse(target);
  if (!Number.isFinite(end) || new Date(end).toISOString().slice(0,10) !== target) return 0;
  return Math.max(0, 1 + (end - Date.parse(today)) / 86400000);
}

import fallback from "../lib/syllabus.json";

export const branches = Object.keys(
  fallback.syllabi,
) as (keyof typeof fallback.syllabi)[];

import { z } from "zod/mini";
const section = z.object({
  name: z.string(),
  chapters: z.array(
    z.object({ name: z.string(), topics: z.array(z.string()) }),
  ),
});
export type Section = z.infer<typeof section>;
export async function load(
  api: string,
  branch: string,
  signal: AbortSignal,
): Promise<Section[]> {
  async function get(path: string) {
    const r = await fetch(api.replace(/\/$/, "") + "/api/v1/exams" + path, {
      signal,
    });
    if (!r.ok) throw Error("Catalogue unavailable");
    return r.json();
  }
  const exams = z
    .array(
      z.object({
        id: z.uuid(),
        branch: z.nullable(z.string()),
        code: z.string(),
      }),
    )
    .parse(await get(""));
  const exam = exams.find((e) => e.code === "TG-ECET-2027-" + branch);
  if (!exam) return [];
  return z
    .object({ subjects: z.array(section) })
    .parse(await get("/" + exam.id + "/tree")).subjects;
}

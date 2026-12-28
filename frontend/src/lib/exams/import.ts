import { z } from "zod/mini";
import type { Practice } from "./library";

const text = z.string().check(z.minLength(1), z.maxLength(6000), z.regex(/\S/));
const pack = z.object({
  exam: text,
  paper: text,
  year: z.int().check(z.gte(1900), z.lte(new Date().getFullYear())),
  url: z.url({ protocol: /^https$/ }),
  questions: z
    .array(
      z.object({
        number: z.int().check(z.gte(1)),
        topic: text,
        stem: text,
        options: z.array(text).check(z.minLength(2), z.maxLength(8)),
        answer: z.int().check(z.gte(0)),
        shortcut: text,
        solution: text,
      }),
    )
    .check(z.minLength(1), z.maxLength(1000)),
});
export function readPack(input: string): { exam: string; items: Practice[] } {
  if (input.length > 3000000) throw Error("File too large");
  const parsed = pack.safeParse(JSON.parse(input));
  if (!parsed.success) throw Error("Check the paper format.");
  const { exam, paper, year, url, questions } = parsed.data;
  const seen = new Set<number>();
  const items = questions.map((q) => {
    if (
      seen.has(q.number) ||
      q.answer >= q.options.length ||
      new Set(q.options.map((o) => o.trim().toLowerCase())).size !==
        q.options.length
    )
      throw Error("Check question " + q.number);
    seen.add(q.number);
    return {
      ...q,
      id: "local-" + exam + "-" + q.number,
      exams: [exam],
      source: { paper, year, url, number: q.number },
    };
  });
  return { exam, items };
}

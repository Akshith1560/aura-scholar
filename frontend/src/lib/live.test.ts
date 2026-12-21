import { expect, test, vi, afterEach } from "vitest";
import { load } from "./live";
afterEach(() => {
  vi.unstubAllGlobals();
});
test("live catalogue resolves the selected branch and validates the tree", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json([{ code: "TG-ECET-2027-CSE", id, branch: "CSE" }]),
    )
    .mockResolvedValueOnce(
      Response.json({ subjects: [{ name: "Engineering", chapters: [] }] }),
    );
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  expect(await load("https://example.org/", "CSE", signal)).toEqual([
    { name: "Engineering", chapters: [] },
  ]);
  expect(fetch).toHaveBeenLastCalledWith(
    "https://example.org/api/v1/exams/" + id + "/tree",
    { signal },
  );
});
test("live catalogue rejects malformed data", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{}])));
  await expect(
    load("https://example.org", "ECE", new AbortController().signal),
  ).rejects.toThrow();
});

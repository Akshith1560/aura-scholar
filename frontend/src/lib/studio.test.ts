import { expect, test, vi, afterEach } from "vitest";
import { client, readReply, SessionExpired } from "./studio";
afterEach(() => {
  vi.unstubAllGlobals();
});
function split(text: string) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (const b of bytes) c.enqueue(new Uint8Array([b]));
      c.close();
    },
  });
}
test("handles UTF-8 and events split across chunks", async () => {
  const data =
    'event: context\ndata: {"citations":[]}\n\nevent: delta\ndata: {"text":"π = "}\n\nevent: delta\ndata: {"text":"3.14…"}\n\nevent: done\ndata: {}\n\n';
  const results: string[] = [];
  const output = await readReply(split(data), (m) => results.push(m.content));
  expect(results).toEqual(["π = ", "π = 3.14…"]);
  expect(output.content).toBe(results[1]);
});
test("rejects interrupted replies", async () => {
  await expect(
    readReply(split('event: delta\ndata: {"text":"part"}\n\n'), vi.fn()),
  ).rejects.toThrow("closed");
  await expect(
    readReply(split('event: error\ndata: {"message":"retry"}\n\n'), vi.fn()),
  ).rejects.toThrow("retry");
});
test("concurrent private requests share one refresh", async () => {
  let refreshed = false;
  const send = vi.fn(async (url: string) => {
    if (url.endsWith("refresh")) {
      refreshed = true;
      return Response.json({});
    }
    return Response.json({}, { status: refreshed ? 200 : 401 });
  });
  vi.stubGlobal("fetch", send);
  const request = client("https://api.example.org/");
  const rows = await Promise.all([
    request("/tutor/threads"),
    request("/ingestion/jobs"),
  ]);
  expect(rows.every((row) => row.ok)).toBe(true);
  expect(
    send.mock.calls.filter(([url]) => url.endsWith("refresh")),
  ).toHaveLength(1);
});

test.each([403, 429, 503])("refresh %i keeps the reconnect path", async status => {
  const send = vi.fn()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({}, { status }));
  vi.stubGlobal("fetch", send);
  await expect(client("")("/auth/me")).rejects.toThrow("reconnect");
});

test("confirmed session expiry returns to login", async () => {
  vi.stubGlobal("fetch", async () => Response.json({}, {status: 401}));
  await expect(client("")("/auth/me")).rejects.toBeInstanceOf(SessionExpired);
});

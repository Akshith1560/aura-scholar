import { expect, test } from "vitest";
import { config } from "./env";
test("demo works without a server and live mode requires HTTP(S)", () => {
  expect(config.parse({}).demo).toBe("true");
  expect(config.safeParse({ demo: "false" }).success).toBe(false);
  expect(config.safeParse({ demo: "false", api: "file:///tmp" }).success).toBe(
    false,
  );
  expect(
    config.safeParse({ demo: "false", api: "https://example.org" }).success,
  ).toBe(true);
});

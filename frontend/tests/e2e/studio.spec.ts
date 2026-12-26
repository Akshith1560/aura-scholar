import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("mobile practice follows the branch and scores a complete set", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await page.getByLabel("Diploma branch").selectOption("CSE");
  await page.getByRole("link", { name: /Practice four/ }).click();
  await expect(page.getByLabel("Diploma branch")).toHaveValue("CSE");
  for (const answer of [2, 2, 2, 2]) {
    await expect(page.locator(".choices button")).toHaveCount(4);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await page.locator(".choices button").nth(answer).click();
    await expect(page.getByRole("status")).toBeVisible();
    await page
      .getByRole("button", { name: /Next question|See results/ })
      .click();
  }
  await expect(page.getByText("4 of 4 correct")).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations
      .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
      .map((v) => v.id),
  ).toEqual([]);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".choices button").first()).toBeEnabled();
});

test("offline fallback stores only public practice", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  try {
    await page.goto("/practice");
    await expect(
      page.getByRole("heading", { name: "Offline practice" }),
    ).toBeVisible();
    await page.locator("summary").first().click();
    await expect(page.locator("details p").first()).toBeVisible();
    const paths = await page.evaluate(async () =>
      (await (await caches.open("aura-public-drills-1")).keys()).map(
        (r) => new URL(r.url).pathname,
      ),
    );
    expect(paths).toEqual(["/offline"]);
  } finally {
    await context.setOffline(false);
  }
});

test("goal setup keeps the branch and redistributes focus time", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page.getByLabel("Diploma branch").selectOption("CSE");
  await page.getByLabel("Target date").fill("2099-01-01");
  await page.getByText("Build schedule").click();
  await expect(
    page.getByRole("heading", { name: "CSE Engineering" }),
  ).toBeVisible();
  await page.getByText("Redistribute block").click();
  await expect(page.locator("meter").first()).toHaveAttribute("value", "35");
  await page.getByText("Start focus").click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByText("Take a diagnostic drill").click();
  await expect(page.getByLabel("Diploma branch")).toHaveValue("CSE");
});

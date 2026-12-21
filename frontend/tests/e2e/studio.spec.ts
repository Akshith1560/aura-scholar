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

import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("switch branches, keyboard-adjust time and export", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByText("Built-in catalogue", { exact: false }),
  ).toBeVisible();
  await page.getByRole("combobox").selectOption("CSE");
  await page.getByText("CSE Engineering · 10 units").click();
  await expect(
    page.getByText("DIGITAL ELECTRONICS", { exact: false }),
  ).toBeVisible();
  await page.getByRole("slider").press("ArrowRight");
  await expect(page.getByText("128 min")).toBeVisible();
  const event = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download plan" }).click();
  expect((await event).suggestedFilename()).toBe("TG-ECET-CSE.txt");
});
for (const width of [320, 390, 1280]) {
  test(
    "no overflow or serious accessibility violations at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/");
      await page.getByRole("combobox").selectOption("Mechanical");
      await page.getByText("Mechanical Engineering · 11 units").click();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const audit = await new AxeBuilder({ page }).analyze();
      expect(
        audit.violations
          .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
          .map((v) => v.id),
      ).toEqual([]);
      await page.screenshot({
        path: "test-results/planner-" + width + ".png",
        fullPage: true,
      });
    },
  );
}

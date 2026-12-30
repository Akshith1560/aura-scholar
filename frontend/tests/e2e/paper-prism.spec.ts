import { expect, test } from "@playwright/test";

test("focus timer accounts for background time, pauses and resets", async ({ page }) => {
  await page.clock.install();
  await page.goto("/paper-prism/index.html");
  const timer = page.locator("#timer-btn");
  const label = page.locator("#t-label");
  await timer.click();
  await page.clock.fastForward(60_000);
  await expect(label).toHaveText("24:00");
  await timer.click();
  await page.clock.fastForward(30_000);
  await expect(label).toHaveText("24:00");
  await timer.click();
  await page.clock.fastForward(1_441_000);
  await expect(timer).toHaveText("Reset");
  await expect(label).toHaveText("00:00");
  await timer.click();
  await expect(label).toHaveText("25:00");
  await expect(timer).toHaveText("Start 25:00");
  await expect(page.locator("#p-arc")).toHaveAttribute("stroke-dashoffset", "0");
});

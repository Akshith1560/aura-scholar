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
      const spareSpace = await page
        .getByLabel("Diploma branch")
        .evaluate((select: HTMLSelectElement) => {
          const context = document.createElement("canvas").getContext("2d")!;
          const css = getComputedStyle(select);
          context.font = css.font;
          const text = select.selectedOptions[0].text;
          return (
            select.clientWidth -
            parseFloat(css.paddingLeft) -
            parseFloat(css.paddingRight) -
            context.measureText(text).width
          );
        });
      expect(spareSpace).toBeGreaterThanOrEqual(20);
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
test("theme and glass preferences survive reload and pass Axe", async ({
  page,
}) => {
  await page.goto("/");
  for (const theme of ["light", "dark", "contrast"]) {
    for (const glass of ["regular", "clear", "tinted"]) {
      await page.getByRole("button", { name: "Appearance" }).click();
      await page.getByLabel("Theme").selectOption(theme);
      await page.getByLabel("Glass").selectOption(glass);
      await page.getByRole("button", { name: "Done" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const audit = await new AxeBuilder({ page }).analyze();
      expect(
        audit.violations
          .filter((v) => ["critical", "serious"].includes(v.impact ?? ""))
          .map((v) => v.id),
      ).toEqual([]);
    }
  }
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "contrast");
  await expect(page.locator("html")).toHaveAttribute("data-glass", "tinted");
});

test.describe("initial HTML", () => {
  test.use({ javaScriptEnabled: false });
  test("demo syllabus is readable before hydration", async ({ page }) => {
    await page.goto("/");
    await page.getByText("ECE Engineering · 8 units").click();
    await expect(
      page.getByText("ELECTRONIC DEVICES AND CIRCUITS", { exact: false }),
    ).toBeVisible();
  });
});

test("contrast preferences remove backdrop effects", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  await page.goto("/");
  const surface = page.locator("header");
  await expect(surface).toHaveAttribute("data-tier", "solid");
  await expect(surface).toHaveCSS("backdrop-filter", "none");
  await expect(page.getByLabel("Diploma branch")).toBeEnabled();
});

test("glass falls back on mobile and responds to motion changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const surface = page.locator("header");
  await expect(surface).toHaveAttribute("data-tier", "blur");
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(surface).toHaveAttribute("data-tier", /lens|blur/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(surface).toHaveAttribute("data-tier", "blur");
});

test("desktop rim tracks the pointer and stops in high contrast", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
    if (!("chrome" in window))
      Object.defineProperty(window, "chrome", { value: {} });
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const header = page.locator("header");
  await expect(header).toHaveAttribute("data-tier", "lens");
  await header.hover({ position: { x: 50, y: 18 } });
  await expect
    .poll(() =>
      header.evaluate((el) => getComputedStyle(el).getPropertyValue("--px")),
    )
    .toMatch(/px$/);
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByLabel("Theme").selectOption("contrast");
  await page.keyboard.press("Escape");
  await expect(header).toHaveAttribute("data-tier", "solid");
  await expect(header).toHaveCSS("backdrop-filter", "none");
});

test("3D respects reduced motion and keeps the original chart", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  await expect(page.getByRole("status")).toContainText("flat chart");
  await expect(page.locator(".ring")).toBeVisible();
});

test("3D loads on demand, supports the keyboard and returns to 2D", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".spatial canvas")).toHaveCount(0);
  const available = await page.evaluate(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  await page.getByRole("button", { name: "Explore in 3D" }).click();
  if (!available) {
    await expect(page.getByRole("status")).toContainText("unavailable");
    return;
  }
  await expect(page.locator(".spatial canvas")).toBeVisible({ timeout: 20000 });
  await page.getByLabel("Rotate chart").press("ArrowRight");
  await expect(page.getByLabel("Rotate chart")).toHaveValue("1");
  await page.getByLabel("Reset rotation").click();
  await expect(page.getByLabel("Rotate chart")).toHaveValue("0");
  await page.getByRole("button", { name: "Use flat chart" }).click();
  await expect(page.locator(".ring")).toBeVisible();
});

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

test("exam library reveals methods and finds a past-paper page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await page.getByRole("link", { name: /Browse exam library/ }).click();
  await page.getByLabel("Find an exam").fill("EAMCET");
  await expect(page.getByRole("button", { name: /EAPCET/ })).toHaveCount(2);
  await page.getByLabel("Find an exam").fill("GATE");
  await page.getByRole("button", { name: /GATE/ }).click();
  await page.getByText("Show quick method").click();
  await expect(page.getByText(/dependent rows/)).toBeVisible();
  await page.locator(".ex-option").nth(1).click();
  await expect(page.getByRole("status")).toContainText("Correct");
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Paper year").selectOption("2025");
  await page.getByLabel("Paper subject").fill("CS-1");
  await page.getByText("Jump to a question").first().click();
  await expect(
    page.getByRole("link", { name: "Question 3", exact: true }).first(),
  ).toHaveAttribute("href", /CS12025.pdf#page=3/);
  await page.getByText("Check a response against the key").click();
  await page
    .getByRole("combobox", { name: "Question", exact: true })
    .selectOption({ label: "3" });
  await expect(page.getByText("Read Q3")).toBeVisible();
  await page.getByLabel("One letter, A to D").fill("C");
  await page.getByText("Check response", { exact: true }).click();
  await expect(page.getByText("Correct · C")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("loads an example locally and clears it on reload", async ({ page }) => {
  await page.goto("/exams");
  await page.getByText("Practice with your own question file").click();
  await page.getByLabel("Load JSON").setInputFiles("public/practice-pack.json");
  await expect(page.getByText(/Local practice file/)).toBeVisible();
  await expect(page.locator(".ex-option")).toHaveCount(4);
  await page.reload();
  await expect(page.getByText(/Local practice file/)).toHaveCount(0);
});

test("mental maths trainer explains carrying", async ({ page }) => {
  await page.goto("/exams");
  await page.getByText(/Vedic-style mental maths/).click();
  await page.getByLabel("Technique").selectOption({ label: "Multiply by 11" });
  await page.getByLabel("57 × 11").fill("627");
  await page.getByText("Check calculation").click();
  await expect(page.getByRole("status")).toContainText("Correct");
  await expect(page.getByRole("status")).toContainText("6 hundreds");
});

test("country filter finds Oxford papers and solution links", async ({
  page,
}) => {
  await page.goto("/exams");
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Exam country").selectOption("United Kingdom");
  await page.getByLabel("Paper year").selectOption("2025");
  await expect(
    page.getByRole("link", { name: /Worked solutions/ }),
  ).toHaveAttribute("href", /websolutions25\.pdf$/);
  await page.getByLabel("Exam country").selectOption("Brazil");
  await expect(
    page.getByRole("link", { name: /Inep archive/ }).first(),
  ).toHaveAttribute("href", /gabaritos\/2025$/);
});

test("Otago practice links to the archive and flags an official correction", async ({
  page,
}) => {
  await page.goto("/exams");
  await page.getByLabel("Find an exam").fill("New Zealand");
  await page.getByRole("button", { name: /Otago Junior/ }).click();
  await page.getByText("Show quick method").click();
  await expect(page.getByText(/multiply by ten and halve/)).toBeVisible();
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Paper year").selectOption("2023");
  await expect(page.getByText(/Otago reports an error/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Worked solutions/ }),
  ).toHaveAttribute("href", /Solutions2023.pdf$/);
});

test("EGMO language choices stay with their own competition day", async ({
  page,
}) => {
  await page.goto("/exams");
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Paper exam").selectOption("egmo");
  await page.getByLabel("Paper year").selectOption("2025");
  await expect(page.getByLabel("Paper language")).toHaveCount(2);
  await page.getByLabel("Paper language").first().selectOption("French");
  await expect(
    page.getByRole("link", { name: /Open French PDF/ }),
  ).toHaveAttribute("href", /egmo14\/paper-day1-French.pdf$/);
  await expect(
    page.getByRole("link", { name: /Open English PDF/ }),
  ).toHaveAttribute("href", /egmo14\/paper-day2-English.pdf$/);
});

test("South African papers offer the matching language and key", async ({
  page,
}) => {
  await page.goto("/exams");
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Exam country").selectOption("South Africa");
  await page.getByLabel("Paper year").selectOption("2026");
  const simba = page.locator("article").filter({ hasText: "Simba" });
  await simba.getByLabel("Paper language").selectOption("isiZulu");
  await expect(
    simba.getByRole("link", { name: /Open isiZulu/ }),
  ).toHaveAttribute("href", /Simba_isiZulu.pdf$/);
  await expect(simba.getByRole("link", { name: /Answer key/ })).toHaveAttribute(
    "href",
    /Simba_Answers.pdf$/,
  );
});

test("NSC changes marking guide and answer book with the paper language", async ({
  page,
}) => {
  await page.goto("/exams");
  await page.getByRole("button", { name: "Paper archive" }).click();
  await page.getByLabel("Paper exam").selectOption("nsc");
  await page.getByLabel("Paper year").selectOption("2024");
  await page.getByLabel("Paper type").selectOption("memo");
  const card = page
    .locator("article")
    .filter({ hasText: "Accounting · November · Paper 1" });
  const guide = card.getByRole("link", { name: /Marking guidelines/ });
  const book = card.getByRole("link", { name: /Blank answer book/ });
  await expect(guide).toBeVisible();
  const oldGuide = await guide.getAttribute("href");
  const oldBook = await book.getAttribute("href");
  await card.getByLabel("Paper language").selectOption("Afrikaans");
  await expect(
    card.getByRole("link", { name: /Open Afrikaans/ }),
  ).toBeVisible();
  await expect(guide).not.toHaveAttribute("href", oldGuide!);
  await expect(book).not.toHaveAttribute("href", oldBook!);
});

import { expect, test } from "@playwright/test";
test("private studio signs in, streams a reply and signs out", async ({
  page,
}) => {
  const exam = "11111111-1111-4111-8111-111111111111";
  let linked = false;
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.split("/api/v1/")[1];
    if (path === "exams")
      return route.fulfill({
        json: [{ id: exam, code: "TG-ECET-2027-ECE", branch: "ECE" }],
      });
    if (path === "auth/me" || path === "auth/refresh")
      return route.fulfill({ status: 401, json: { detail: "Sign in" } });
    if (path === "auth/login")
      return route.fulfill({ json: { name: "Test learner" } });
    if (path === "auth/logout") return route.fulfill({ status: 204 });
    if (path === "tutor/threads")
      return route.fulfill({
        json: {
          id: "session",
          title: "Test session",
          exam_id: exam,
          mode: "auto",
        },
      });
    if (path === "tutor/threads/session/stream") {
      linked = route.request().postDataJSON().use_documents;
      return route.fulfill({
        contentType: "text/event-stream",
        body: 'event: context\ndata: {"citations":[{"number":1,"page":3,"excerpt":"Voltage"}]}\n\nevent: delta\ndata: {"text":"What is the current?"}\n\nevent: done\ndata: {}\n\n',
      });
    }
    return route.abort();
  });
  await page.goto("/studio");
  await page.getByLabel("Email", { exact: true }).fill("tester@example.org");
  await page.getByLabel(/Password ·/).fill("testing-credentials");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "Enter a question",
  );
  await page.getByLabel("Question", { exact: true }).fill("Explain resistance");
  await page.getByLabel("Include matching private notes").check();
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByText("What is the current?")).toBeVisible();
  expect(linked).toBe(true);
  await page.getByText("Source [1] · page 3").click();
  await expect(page.getByText("Voltage")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Sign in to study")).toBeVisible();
});

test("custom exam solver sends only the pasted problem", async ({ page }) => {
  await page.route("**/api/v1/tutor/paper-solution", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      exam: "CUET",
      question: "25% of 80?",
    });
    await route.fulfill({ json: { solution: "Divide by four to get 20." } });
  });
  await page.goto("/exams");
  await page.getByText("Solve a question from any exam").click();
  await page.getByLabel("Exam name", { exact: true }).fill("CUET");
  await page.getByLabel("Question and options").fill("25% of 80?");
  await page
    .getByRole("button", { name: "Explain the quickest method" })
    .click();
  await expect(page.getByText("Divide by four to get 20.")).toBeVisible();
});

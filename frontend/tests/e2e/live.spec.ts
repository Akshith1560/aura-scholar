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
        body: 'event: context\ndata: {"citations":[{"number":1,"page":3,"excerpt":"Voltage"}]}\n\nevent: delta\ndata: {"text":"What is the current? $$I=V/R$$\\n```mermaid\\nflowchart TD\\nA[Voltage] --> B[Current]\\n```"}\n\nevent: done\ndata: {}\n\n',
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
  await expect(page.locator(".math .katex")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".diagram img")).toBeVisible({ timeout: 15000 });
  expect(linked).toBe(true);
  await page.getByText("Source [1] · page 3").click();
  await expect(page.getByText("Voltage")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Sign in to study")).toBeVisible();
});

test("signed-in learner completes a drill, diagnoses a mistake and rates a card", async ({
  page,
}) => {
  const exam = "11111111-1111-4111-8111-111111111111";
  const item = {
    section: "Physics",
    prompt: "Unit of current?",
    options: ["Volt", "Ampere"],
    choice: null as null | number,
    marked: false,
    time: 2,
    visited: true,
  };
  const quiz = {
    id: "a",
    version: 0,
    index: 0,
    seconds: 54,
    paused: false,
    items: [item],
    score: null as null | number,
  };
  let diagnosis = "",
    rated = false;
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.split("/api/v1/")[1];
    const reply = (json: unknown) =>
      route.fulfill({
        contentType: "application/json",
        body: JSON.stringify(json),
      });
    if (path === "exams")
      return reply([{ id: exam, code: "TG-ECET-2027-ECE" }]);
    if (path === "auth/me") return reply({ name: "Learner" });
    if (path === "quizzes/options")
      return reply({
        chapters: [{ id: "motion", name: "Motion", count: 1 }],
        mock: false,
        years: [],
      });
    if (path === "quizzes")
      return reply(request.method() === "GET" ? null : quiz);
    if (path === "quizzes/a") {
      const body = request.postDataJSON();
      expect(body.version).toBe(quiz.version++);
      if (body.action === "save") item.choice = body.choice;
      if (body.action === "pause" || body.action === "resume")
        quiz.paused = body.action === "pause";
      if (body.action === "submit") {
        quiz.score = 0;
        Object.assign(item, {
          key: 1,
          solution: "Current is measured in amperes.",
        });
      }
      return reply(quiz);
    }
    if (path === "mistakes")
      return reply([
        {
          id: "m",
          prompt: item.prompt,
          answer: "Ampere",
          cause: diagnosis || "UNCLASSIFIED",
          solution: "Review units.",
        },
      ]);
    if (path === "mistakes/m") {
      diagnosis = request.postDataJSON().cause;
      return reply({ saved: true });
    }
    if (path === "flashcards")
      return reply(
        rated ? [] : [{ id: "f", front: item.prompt, back: "Ampere", reps: 0 }],
      );
    if (path === "flashcards/f") {
      rated = request.postDataJSON().rating === 3;
      return reply({ due: "2030-01-01T00:00:00Z" });
    }
    if (path === "analytics")
      return reply({
        history: [{ id: "a", score: 0, total: 1, at: "2026-12-22" }],
        time_traps: 0,
        causes: { CONCEPT_GAP: 1 },
        measured: [
          {
            id: "motion",
            unit: "Physics",
            accuracy: 0,
            attempts: 1,
            seconds: 2,
            mastery: 0.3,
            weight: 2,
            recall: [1, 0.7, 0.4, 0.2],
          },
        ],
        priorities: [],
        unassessed: 3,
      });
    return route.abort();
  });
  await page.goto("/practice");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByLabel("Drill focus").selectOption("motion");
  await click("Start timed drill");
  await click("A · Volt");
  await click("Pause");
  await click("Resume");
  page.once("dialog", (dialog) => dialog.accept());
  await click("Finish drill");
  await expect(page.getByText("0 of 1 correct")).toBeVisible();
  await page.getByRole("link", { name: /mistakes/i }).click();
  await page.getByLabel("What went wrong?").selectOption("CONCEPT_GAP");
  await click("Save diagnosis");
  await expect(page.getByText("Notebook updated.")).toBeVisible();
  expect(diagnosis).toBe("CONCEPT_GAP");
  await page.getByRole("link", { name: /flashcards/i }).click();
  await page.getByText("Reveal answer").click();
  await click("Good");
  await expect(page.getByText(/No cards due/)).toBeVisible();
  await page.getByRole("link", { name: /analytics/i }).click();
  await expect(page.getByText("0/1")).toBeVisible();
  await page.getByText("Physics · 30% mastery").click();
  await expect(page.getByText("30 days")).toBeVisible();
});

import { test, expect } from "@playwright/test";

const TODO_URL = "https://demo.playwright.dev/todomvc/#/";

// ─── Passing tests ───────────────────────────────────────────────

test("can add a new todo item", async ({ page }) => {
  await page.goto(TODO_URL);
  await page.locator(".new-todo").fill("Buy groceries");
  await page.locator(".new-todo").press("Enter");
  await expect(page.locator(".todo-list li")).toHaveCount(1);
  await expect(page.locator(".todo-list li")).toHaveText("Buy groceries");
});

test("can mark a todo as completed", async ({ page }) => {
  await page.goto(TODO_URL);
  await page.locator(".new-todo").fill("Walk the dog");
  await page.locator(".new-todo").press("Enter");
  await page.locator(".todo-list li .toggle").click();
  await expect(page.locator(".todo-list li")).toHaveClass(/completed/);
});

// ─── MEDIUM: Multi-step filter workflow with wrong selectors + assertion ──

test("should filter and count active todos after completing some", async ({ page }) => {
  await page.goto(TODO_URL);

  // Add 3 todos
  for (const item of ["Write tests", "Review PR", "Deploy app"]) {
    await page.locator(".new-todo").fill(item);
    await page.locator(".new-todo").press("Enter");
  }

  // Complete first and third
  await page.locator(".todo-list li:nth-child(1) .toggle").click();
  await page.locator(".todo-list li:nth-child(3) .toggle").click();

  // Bug 1: wrong href — actual is "#/active", not "#/active-items"
  await page.locator('a[href="#/active"]').click({ timeout: 3000 });

  // Bug 2: should see only 1 active item, but asserts wrong count text
  // Actual text is "1 item left", not "1 items remaining"
  await expect(page.locator(".todo-count")).toHaveText("1 item left");

  // Verify the right item is visible
  await expect(page.locator(".todo-list li")).toHaveCount(1);
  await expect(page.locator(".todo-list li label")).toHaveText("Review PR");
});

// ─── HARD: Edit + delete workflow with 3 different bugs ──────────

test("should edit a todo and then delete another", async ({ page }) => {
  await page.goto(TODO_URL);

  // Add 2 todos
  await page.locator(".new-todo").fill("Original task");
  await page.locator(".new-todo").press("Enter");
  await page.locator(".new-todo").fill("Task to delete");
  await page.locator(".new-todo").press("Enter");

  // Double-click to edit first todo
  await page.locator(".todo-list li:first-child label").dblclick();

  // Bug 1: wrong edit selector — actual class is ".edit", not ".edit-field"
  const editInput = page.locator(".todo-list li:first-child .edit");
  await editInput.fill("Updated task");

  // Bug 2: wrong key to commit edit — should be "Enter", not "Tab"
  await editInput.press("Enter");

  // Verify edit took effect
  await expect(page.locator(".todo-list li:first-child label")).toHaveText("Updated task");

  // Delete second todo by hovering and clicking destroy
  await page.locator(".todo-list li:nth-child(2)").hover();
  // Bug 3: wrong destroy selector — actual class is ".destroy", not ".delete-btn"
  await page.locator(".todo-list li:nth-child(2) .destroy").click({ timeout: 3000 });

  // Verify only 1 todo remains
  await expect(page.locator(".todo-list li")).toHaveCount(1);
  await expect(page.locator(".todo-list li label")).toHaveText("Updated task");
});

import { test, expect } from "@playwright/test";

/**
 * User profile management tests.
 * SHARD 2 FAILURE: Only runs in shard 2 (second half of tests alphabetically)
 */

test("user profile > should update display name", async ({ page }) => {
  await page.goto("https://demo.playwright.dev/todomvc");
  await page.fill(".new-todo", "John Doe");
  await page.press(".new-todo", "Enter");
  await expect(page.locator(".todo-list li")).toBeVisible({ timeout: 3000 });
});

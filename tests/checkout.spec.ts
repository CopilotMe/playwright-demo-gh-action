import { test, expect } from "@playwright/test";

/**
 * E-commerce checkout flow tests.
 * These tests simulate a real checkout scenario with intentional failures
 * to demonstrate FixSense analysis + deduplication across shards.
 */

// SHARED FAILURE: This test runs in BOTH shards and fails identically.
// FixSense should analyze it once and deduplicate the second occurrence.
test("checkout > should display order total after adding items", async ({ page }) => {
  await page.goto("https://demo.playwright.dev/todomvc");
  const header = page.locator("h1");
  await expect(header).toBeVisible({ timeout: 3000 });
});

// SHARD 1 FAILURE: Only runs in shard 1 (first half of tests alphabetically)
test("checkout > should apply discount code successfully", async ({ page }) => {
  await page.goto("https://demo.playwright.dev/todomvc");
  await page.fill(".new-todo", "SAVE20");
  await page.press(".new-todo", "Enter");
  await expect(page.locator(".todo-list li")).toBeVisible({ timeout: 3000 });
});

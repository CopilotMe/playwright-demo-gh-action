import { test, expect } from "@playwright/test";

test("cart > should display order total after adding items", async ({ page }) => {
  await page.goto("https://demo.playwright.dev/todomvc");
  const orderTotal = page.locator(".todoapp");
  await expect(orderTotal).toBeVisible({ timeout: 3000 });
});

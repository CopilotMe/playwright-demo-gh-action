import { test, expect } from "@playwright/test";

test("page has correct heading", async ({ page }) => {
  await page.goto("https://example.com");
  const heading = page.locator("h1");
  await expect(heading).toHaveText("Example Domian");
});

import { test, expect } from "@playwright/test";

/**
 * Visual Regression & Screenshot Testing - captures and compares
 * screenshots for visual consistency across changes.
 * Uses Playwright's built-in toHaveScreenshot() for pixel comparison.
 */

test.describe("Visual Regression Testing", () => {
  test("full page screenshot matches baseline", async ({ page }) => {
    await page.goto("https://example.com");
    await expect(page).toHaveScreenshot("example-full-page.png", {
      fullPage: true,
      maxDiffPixelRatio: 0.01,
    });
  });

  test("heading element screenshot matches baseline", async ({ page }) => {
    await page.goto("https://example.com");
    const heading = page.locator("h1");
    await expect(heading).toHaveScreenshot("example-heading.png");
  });

  test("page content area screenshot matches baseline", async ({ page }) => {
    await page.goto("https://example.com");
    const body = page.locator("body > div");
    await expect(body).toHaveScreenshot("example-content-area.png", {
      maxDiffPixelRatio: 0.02,
    });
  });

  test("todomvc empty state screenshot", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    await expect(page).toHaveScreenshot("todomvc-empty-state.png", {
      fullPage: true,
      maxDiffPixelRatio: 0.01,
    });
  });

  test("todomvc with items screenshot", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    const input = page.locator(".new-todo");
    await input.fill("Visual test item 1");
    await input.press("Enter");
    await input.fill("Visual test item 2");
    await input.press("Enter");

    await expect(page).toHaveScreenshot("todomvc-with-items.png", {
      fullPage: true,
      maxDiffPixelRatio: 0.01,
    });
  });
});

import { test, expect } from "@playwright/test";

/**
 * Accessibility Testing - validates semantic HTML, ARIA attributes,
 * keyboard navigation, focus management, and screen-reader friendliness.
 */

test.describe("Accessibility Testing", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
  });

  test("input has proper placeholder for screen readers", async ({ page }) => {
    const input = page.locator(".new-todo");
    await expect(input).toHaveAttribute("placeholder", "What needs to be done?");
  });

  test("todo list uses semantic list elements", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Accessible todo");
    await input.press("Enter");

    const list = page.locator(".todo-list");
    await expect(list).toBeVisible();

    const listItems = page.locator(".todo-list li");
    await expect(listItems).toHaveCount(1);
  });

  test("checkbox toggle is keyboard accessible", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Keyboard test");
    await input.press("Enter");

    const toggle = page.locator(".todo-list li .toggle");
    await toggle.focus();
    await toggle.press("Space");

    await expect(page.locator(".todo-list li")).toHaveClass(/completed/);
  });

  test("input field receives focus on page load", async ({ page }) => {
    const input = page.locator(".new-todo");
    await expect(input).toBeFocused();
  });

  test("interactive elements are focusable via Tab", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Tab test");
    await input.press("Enter");

    await page.keyboard.press("Tab");

    const focusedElement = page.locator(":focus");
    await expect(focusedElement).toBeVisible();
  });

  test("page has proper heading hierarchy", async ({ page }) => {
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("todos");
  });

  test("completed todos are visually distinguishable", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Style test");
    await input.press("Enter");

    const toggle = page.locator(".todo-list li .toggle");
    await toggle.click();

    const completedItem = page.locator(".todo-list li.completed label");
    const textDecoration = await completedItem.evaluate(
      (el) => getComputedStyle(el).textDecorationLine
    );
    expect(textDecoration).toBe("line-through");
  });

  test("color contrast - text is visible against background", async ({
    page,
  }) => {
    const input = page.locator(".new-todo");
    await input.fill("Contrast test");
    await input.press("Enter");

    const label = page.locator(".todo-list li label");
    const color = await label.evaluate((el) => {
      const style = getComputedStyle(el);
      return { color: style.color, background: style.backgroundColor };
    });

    // Ensure text color is not transparent or invisible
    expect(color.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(color.color).not.toBe("transparent");
  });
});

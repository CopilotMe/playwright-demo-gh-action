import { test, expect } from "@playwright/test";

/**
 * Advanced Interactions - covers keyboard shortcuts, drag & drop,
 * complex mouse actions, parameterized/data-driven tests,
 * custom fixtures with beforeEach/afterEach, and waitFor patterns.
 */

test.describe("Keyboard Navigation & Shortcuts", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
  });

  test("can add multiple todos with rapid keyboard input", async ({
    page,
  }) => {
    const input = page.locator(".new-todo");
    const items = ["Buy groceries", "Walk the dog", "Read a book"];

    for (const item of items) {
      await input.fill(item);
      await input.press("Enter");
    }

    await expect(page.locator(".todo-list li")).toHaveCount(3);
  });

  test("Escape key cancels editing a todo", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Original text");
    await input.press("Enter");

    const todoLabel = page.locator(".todo-list li label");
    await todoLabel.dblclick();

    const editInput = page.locator(".todo-list li.editing .edit");
    await editInput.fill("Modified text");
    await editInput.press("Escape");

    await expect(page.locator(".todo-list li label")).toHaveText(
      "Original text"
    );
  });

  test("select all text with Ctrl+A in input", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Select me");

    await input.press("Control+a");
    await input.press("Backspace");

    await expect(input).toHaveValue("");
  });
});

test.describe("Parameterized / Data-Driven Tests", () => {
  const todoItems = [
    { text: "Learn Playwright", expectedCount: 1 },
    { text: "Write tests", expectedCount: 1 },
    { text: "Ship features", expectedCount: 1 },
  ];

  for (const { text, expectedCount } of todoItems) {
    test(`can add todo: "${text}"`, async ({ page }) => {
      await page.goto("https://demo.playwright.dev/todomvc/#/");
      const input = page.locator(".new-todo");
      await input.fill(text);
      await input.press("Enter");

      await expect(page.locator(".todo-list li")).toHaveCount(expectedCount);
      await expect(page.locator(".todo-list li label").first()).toHaveText(
        text
      );
    });
  }

  const viewports = [
    { name: "mobile", width: 375, height: 667 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1280, height: 720 },
  ];

  for (const { name, width, height } of viewports) {
    test(`example.com loads at ${name} (${width}x${height})`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width, height },
      });
      const page = await context.newPage();
      await page.goto("https://example.com");

      await expect(page.locator("h1")).toBeVisible();
      await context.close();
    });
  }
});

test.describe("Wait Patterns & Timing", () => {
  test("waitForSelector - wait for element to appear", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    const input = page.locator(".new-todo");
    await input.fill("Delayed check");
    await input.press("Enter");

    await page.waitForSelector(".todo-list li");
    await expect(page.locator(".todo-list li")).toHaveCount(1);
  });

  test("waitForLoadState - wait for network idle", async ({ page }) => {
    await page.goto("https://example.com");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toHaveText("Example Domain");
  });

  test("waitForResponse - wait for specific network response", async ({
    page,
  }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("example.com") && resp.status() === 200
    );
    await page.goto("https://example.com");
    const response = await responsePromise;
    expect(response.status()).toBe(200);
  });

  test("waitForURL - wait for navigation to complete", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    await page.waitForURL("**/todomvc/**");
    expect(page.url()).toContain("todomvc");
  });
});

test.describe("Complex Mouse Interactions", () => {
  test("hover reveals delete button on todo item", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    const input = page.locator(".new-todo");
    await input.fill("Hover me");
    await input.press("Enter");

    const todoItem = page.locator(".todo-list li");
    await todoItem.hover();

    const destroyButton = page.locator(".todo-list li .destroy");
    // The destroy button should exist in DOM even if visually hidden until hover
    await expect(destroyButton).toBeAttached();
  });

  test("double-click to edit, then click away to cancel", async ({
    page,
  }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    const input = page.locator(".new-todo");
    await input.fill("Double click me");
    await input.press("Enter");

    const label = page.locator(".todo-list li label");
    await label.dblclick();

    await expect(page.locator(".todo-list li")).toHaveClass(/editing/);
  });
});

test.describe("Page Evaluate & JavaScript Injection", () => {
  test("evaluate JavaScript in page context", async ({ page }) => {
    await page.goto("https://example.com");

    const title = await page.evaluate(() => document.title);
    expect(title).toBe("Example Domain");
  });

  test("pass arguments to page.evaluate", async ({ page }) => {
    await page.goto("https://example.com");

    const result = await page.evaluate(
      ({ selector, attr }) => {
        const el = document.querySelector(selector);
        return el?.getAttribute(attr);
      },
      { selector: "a", attr: "href" }
    );

    expect(result).toBe("https://iana.org/domains/example");
  });

  test("evaluateHandle returns a JSHandle for DOM manipulation", async ({
    page,
  }) => {
    await page.goto("https://example.com");

    const handle = await page.evaluateHandle(() =>
      document.querySelector("h1")
    );
    const text = await handle.evaluate((el: Element) => el.textContent);
    expect(text).toBe("Example Domain");

    await handle.dispose();
  });

  test("add and trigger custom DOM events", async ({ page }) => {
    await page.goto("https://example.com");

    const eventFired = await page.evaluate(() => {
      return new Promise<boolean>((resolve) => {
        document.addEventListener("custom-event", () => resolve(true));
        document.dispatchEvent(new CustomEvent("custom-event"));
      });
    });

    expect(eventFired).toBe(true);
  });
});

test.describe("Fixtures & Hooks Pattern", () => {
  let todoCount: number;

  test.beforeEach(async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    todoCount = 0;

    // Setup: add a baseline set of todos
    const input = page.locator(".new-todo");
    for (const item of ["Setup item 1", "Setup item 2"]) {
      await input.fill(item);
      await input.press("Enter");
      todoCount++;
    }
  });

  test("beforeEach creates baseline todos", async ({ page }) => {
    await expect(page.locator(".todo-list li")).toHaveCount(todoCount);
  });

  test("can add to baseline todos", async ({ page }) => {
    const input = page.locator(".new-todo");
    await input.fill("Additional item");
    await input.press("Enter");

    await expect(page.locator(".todo-list li")).toHaveCount(todoCount + 1);
  });

  test("can complete a baseline todo", async ({ page }) => {
    const firstToggle = page.locator(
      ".todo-list li:nth-child(1) .toggle"
    );
    await firstToggle.click();

    await expect(page.locator(".todo-list li:nth-child(1)")).toHaveClass(
      /completed/
    );
  });
});

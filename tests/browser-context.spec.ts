import { test, expect } from "@playwright/test";

/**
 * Browser Context Testing - covers viewport/responsive testing,
 * localStorage/sessionStorage, cookies, multi-tab handling,
 * and browser permissions.
 */

test.describe("Viewport & Responsive Testing", () => {
  test("page renders correctly at mobile viewport", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 375, height: 667 },
    });
    const page = await context.newPage();
    await page.goto("https://example.com");

    await expect(page.locator("h1")).toBeVisible();
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBe(375);
    expect(viewportSize?.height).toBe(667);

    await context.close();
  });

  test("page renders correctly at tablet viewport", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 768, height: 1024 },
    });
    const page = await context.newPage();
    await page.goto("https://example.com");

    await expect(page.locator("h1")).toBeVisible();
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBe(768);

    await context.close();
  });

  test("page renders correctly at desktop viewport", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });
    const page = await context.newPage();
    await page.goto("https://example.com");

    await expect(page.locator("h1")).toBeVisible();
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBe(1920);

    await context.close();
  });
});

test.describe("Local Storage & Session Storage", () => {
  test("can set and read localStorage", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");

    await page.evaluate(() => {
      localStorage.setItem("test-key", "test-value");
    });

    const value = await page.evaluate(() =>
      localStorage.getItem("test-key")
    );
    expect(value).toBe("test-value");
  });

  test("todomvc persists todos in localStorage", async ({ page }) => {
    await page.goto("https://demo.playwright.dev/todomvc/#/");
    const input = page.locator(".new-todo");
    await input.fill("Persist me");
    await input.press("Enter");

    const stored = await page.evaluate(() =>
      localStorage.getItem("react-todos")
    );
    expect(stored).not.toBeNull();

    const todos = JSON.parse(stored!);
    expect(todos.length).toBe(1);
    expect(todos[0].title).toBe("Persist me");
  });

  test("can set and read sessionStorage", async ({ page }) => {
    await page.goto("https://example.com");

    await page.evaluate(() => {
      sessionStorage.setItem("session-key", "session-value");
    });

    const value = await page.evaluate(() =>
      sessionStorage.getItem("session-key")
    );
    expect(value).toBe("session-value");
  });
});

test.describe("Cookie Management", () => {
  test("can set and retrieve cookies", async ({ context, page }) => {
    await page.goto("https://example.com");

    await context.addCookies([
      {
        name: "test-cookie",
        value: "cookie-value",
        domain: "example.com",
        path: "/",
      },
    ]);

    const cookies = await context.cookies();
    const testCookie = cookies.find((c) => c.name === "test-cookie");
    expect(testCookie).toBeDefined();
    expect(testCookie!.value).toBe("cookie-value");
  });

  test("can clear cookies", async ({ context, page }) => {
    await page.goto("https://example.com");

    await context.addCookies([
      {
        name: "temp-cookie",
        value: "temp-value",
        domain: "example.com",
        path: "/",
      },
    ]);

    await context.clearCookies();
    const cookies = await context.cookies();
    const tempCookie = cookies.find((c) => c.name === "temp-cookie");
    expect(tempCookie).toBeUndefined();
  });
});

test.describe("Multi-Tab / Popup Handling", () => {
  test("can open and interact with multiple tabs", async ({ context }) => {
    const page1 = await context.newPage();
    const page2 = await context.newPage();

    await page1.goto("https://example.com");
    await page2.goto("https://demo.playwright.dev/todomvc/#/");

    await expect(page1.locator("h1")).toHaveText("Example Domain");
    await expect(page2.locator("h1")).toHaveText("todos");

    const pages = context.pages();
    expect(pages.length).toBeGreaterThanOrEqual(2);

    await page1.close();
    await page2.close();
  });

  test("handle popup window", async ({ page }) => {
    await page.goto("https://example.com");

    // Create a link that opens in a new tab and listen for the popup
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      page.evaluate(() => {
        const link = document.createElement("a");
        link.href = "https://example.com";
        link.target = "_blank";
        link.textContent = "Open new tab";
        document.body.appendChild(link);
        link.click();
      }),
    ]);

    await popup.waitForLoadState();
    await expect(popup.locator("h1")).toHaveText("Example Domain");
    await popup.close();
  });
});

test.describe("Browser Context Isolation", () => {
  test("separate contexts do not share state", async ({ browser }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    await page1.goto("https://example.com");
    await page2.goto("https://example.com");

    await context1.addCookies([
      {
        name: "context-cookie",
        value: "from-context-1",
        domain: "example.com",
        path: "/",
      },
    ]);

    const cookies1 = await context1.cookies();
    const cookies2 = await context2.cookies();

    expect(cookies1.find((c) => c.name === "context-cookie")).toBeDefined();
    expect(
      cookies2.find((c) => c.name === "context-cookie")
    ).toBeUndefined();

    await context1.close();
    await context2.close();
  });
});

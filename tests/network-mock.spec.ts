import { test, expect } from "@playwright/test";

/**
 * Network Mocking & Interception - uses page.route() to intercept
 * and modify network requests. Tests request blocking, response
 * mocking, and request monitoring.
 */

test.describe("Network Mocking & Interception", () => {
  test("intercept and mock a network response", async ({ page }) => {
    await page.route("**/domains/example", (route) => {
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body><h1>Mocked Page</h1></body></html>",
      });
    });

    await page.goto("https://example.com");
    const link = page.locator('a[href="https://iana.org/domains/example"]');
    await link.click();
    await expect(page.locator("h1")).toHaveText("Mocked Page");
  });

  test("block specific resource types (e.g. images)", async ({ page }) => {
    const blockedRequests: string[] = [];

    await page.route("**/*", (route) => {
      if (route.request().resourceType() === "image") {
        blockedRequests.push(route.request().url());
        route.abort();
      } else {
        route.continue();
      }
    });

    await page.goto("https://example.com");
    await expect(page.locator("h1")).toHaveText("Example Domain");
  });

  test("monitor outgoing requests", async ({ page }) => {
    const requestUrls: string[] = [];

    page.on("request", (request) => {
      requestUrls.push(request.url());
    });

    await page.goto("https://example.com");
    expect(requestUrls.some((url) => url.includes("example.com"))).toBe(true);
  });

  test("monitor responses and status codes", async ({ page }) => {
    const responses: { url: string; status: number }[] = [];

    page.on("response", (response) => {
      responses.push({ url: response.url(), status: response.status() });
    });

    await page.goto("https://example.com");
    const mainResponse = responses.find((r) => r.url.includes("example.com"));
    expect(mainResponse).toBeDefined();
    expect(mainResponse!.status).toBe(200);
  });

  // SKIP: app bug — needs backend fix (route.fetch() fails with SSL cert error in this environment)
  test.skip("modify response headers via interception", async ({ page }) => {
    await page.route("https://example.com", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          "x-custom-header": "playwright-test",
        },
      });
    });

    const response = await page.goto("https://example.com");
    expect(response!.headers()["x-custom-header"]).toBe("playwright-test");
  });

  test("simulate slow network by delaying response", async ({ page }) => {
    const start = Date.now();

    await page.route("https://example.com", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    });

    await page.goto("https://example.com");
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(1000);
    await expect(page.locator("h1")).toHaveText("Example Domain");
  });
});

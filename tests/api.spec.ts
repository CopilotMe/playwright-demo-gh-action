import { test, expect } from "@playwright/test";

/**
 * API Testing - uses Playwright's built-in `request` fixture
 * to make HTTP requests without a browser context.
 * Tests REST API endpoints directly for status codes, headers, and response bodies.
 */

test.describe("API Testing", () => {
  test("GET request returns correct status and JSON body", async ({
    request,
  }) => {
    const response = await request.get(
      "https://jsonplaceholder.typicode.com/posts/1"
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");

    const body = await response.json();
    expect(body).toHaveProperty("id", 1);
    expect(body).toHaveProperty("userId");
    expect(body).toHaveProperty("title");
    expect(body).toHaveProperty("body");
  });

  test("GET list endpoint returns array of items", async ({ request }) => {
    const response = await request.get(
      "https://jsonplaceholder.typicode.com/posts?_limit=5"
    );
    expect(response.status()).toBe(200);

    const posts = await response.json();
    expect(Array.isArray(posts)).toBe(true);
    expect(posts.length).toBeLessThanOrEqual(5);

    for (const post of posts) {
      expect(post).toHaveProperty("id");
      expect(post).toHaveProperty("title");
    }
  });

  test("POST request creates a resource", async ({ request }) => {
    const response = await request.post(
      "https://jsonplaceholder.typicode.com/posts",
      {
        data: {
          title: "Playwright API Test",
          body: "Testing POST requests",
          userId: 1,
        },
      }
    );
    expect(response.status()).toBe(201);

    const body = await response.json();
    expect(body).toHaveProperty("id");
    expect(body.title).toBe("Playwright API Test");
  });

  test("PUT request updates a resource", async ({ request }) => {
    const response = await request.put(
      "https://jsonplaceholder.typicode.com/posts/1",
      {
        data: {
          id: 1,
          title: "Updated Title",
          body: "Updated body",
          userId: 1,
        },
      }
    );
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.title).toBe("Updated Title");
  });

  test("DELETE request removes a resource", async ({ request }) => {
    const response = await request.delete(
      "https://jsonplaceholder.typicode.com/posts/1"
    );
    expect(response.status()).toBe(200);
  });

  test("404 response for non-existent resource", async ({ request }) => {
    const response = await request.get(
      "https://jsonplaceholder.typicode.com/posts/99999"
    );
    expect(response.status()).toBe(404);
  });

  test("response headers contain expected values", async ({ request }) => {
    const response = await request.get(
      "https://jsonplaceholder.typicode.com/posts/1"
    );
    const headers = response.headers();
    expect(headers["content-type"]).toContain("application/json");
    expect(headers).toHaveProperty("cache-control");
  });
});

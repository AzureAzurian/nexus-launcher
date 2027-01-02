import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("loads the library and default welcome banner", async ({ page }) => {
  await expect(page).toHaveTitle("NEXUS Link");
  await expect(page.getByRole("heading", { name: "Your Library" })).toBeVisible();
  await expect(page.getByText("Welcome to NEXUS.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sample Game" })).toBeVisible();
});

test("navigates between all primary pages", async ({ page }) => {
  await page.getByRole("button", { name: /Profiles/ }).click();
  await expect(page.getByRole("heading", { name: "NEXUS Profiles" })).toBeVisible();

  await page.getByRole("button", { name: /Customize/ }).click();
  await expect(page.getByRole("heading", { name: "Make NEXUS yours" })).toBeVisible();

  await page.getByRole("button", { name: /Settings/ }).click();
  await expect(page.locator("#page-title")).toHaveText("Settings");
});

test("saves appearance and library preferences across reloads", async ({ page }) => {
  await page.getByRole("button", { name: /Customize/ }).click();
  await page.locator("#setting-theme").selectOption("light");
  await page.locator("#setting-view").selectOption("list");
  await page.getByRole("button", { name: "Save preferences" }).click();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-library-view", "list");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-library-view", "list");
  await expect(page.locator(".game-collection")).toHaveClass(/list-view/);
});

test("restores default customization settings", async ({ page }) => {
  await page.getByRole("button", { name: /Customize/ }).click();
  await page.locator("#setting-theme").selectOption("light");
  await page.getByRole("button", { name: "Save preferences" }).click();

  await page.getByRole("button", { name: "Restore defaults" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-library-view", "grid");
});

test("saves profile edits and renders user text safely", async ({ page }) => {
  await page.getByRole("button", { name: /Profiles/ }).click();
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.locator("#display-name").fill("<img src=x>");
  await page.locator("#profile-bio").fill("<script>window.pwned=true</script>");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.locator(".profile-card h2")).toHaveText("<img src=x>");
  await expect(page.locator(".profile-card h2 img")).toHaveCount(0);
  await expect(page.locator(".profile-bio")).toContainText("<script>");
  await expect(page.locator(".profile-bio script")).toHaveCount(0);

  await page.reload();
  await page.getByRole("button", { name: /Profiles/ }).click();
  await expect(page.locator(".profile-card h2")).toHaveText("<img src=x>");
});

test("blocks navigation when the user cancels discarding changes", async ({ page }) => {
  await page.getByRole("button", { name: /Customize/ }).click();
  await page.locator("#setting-theme").selectOption("light");

  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: /Library/ }).click();

  await expect(page.getByRole("heading", { name: "Make NEXUS yours" })).toBeVisible();
});

test("fits a narrow mobile-sized viewport without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});


test("startup screen uses the saved theme and dismisses when initialization completes", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("nexus-app-settings", JSON.stringify({
    theme: "light", layout: "sidebar", accent: "#5865f2",
    libraryView: "grid", coverSize: "medium", spacing: "comfortable", showWelcome: true
  })));
  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => page.locator("#startup-wordmark-light").evaluate(image => ({
    display: getComputedStyle(image).display,
    loaded: image.complete && image.naturalWidth > 0
  }))).toEqual({ display: "block", loaded: true });
  await expect(page.locator("#startup-screen")).toHaveClass(/is-ready/);
  await expect(page.locator("#startup-screen")).toHaveAttribute("aria-hidden", "true");
});

test("startup screen reports an application module startup failure", async ({ page }) => {
  await page.route("**/src/app.js**", route => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: 'throw new Error("Simulated startup failure");'
  }));

  await page.goto("/");
  await expect(page.locator("#startup-error")).toBeVisible();
  await expect(page.locator("#startup-error")).toContainText("couldn't start");
  await expect(page.locator("#startup-screen")).toHaveAttribute("data-state", "error");
});

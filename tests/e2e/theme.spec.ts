import { expect, test } from "@playwright/test";

// Owner decision: the first visit is always light (even if the device prefers dark);
// a visitor's own choice is remembered.
test.use({ colorScheme: "dark" });

test("first visit opens light, toggle switches to dark and is remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

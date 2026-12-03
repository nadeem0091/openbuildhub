import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("sample-pass-123");
  const b = page.getByRole("button", { name: "Sign in", exact: true });
  await b.scrollIntoViewIfNeeded();
  await b.click();
  await expect(page).toHaveURL(/\/settings\/profile/);
}

test("admin opens the admin panel from the menu and signs out", async ({ page }, info) => {
  await signIn(page, "admin-team@sample.test");
  const menu = page.getByRole("button", { name: /Account menu for/ });
  await menu.click();
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeInViewport();
  await page.screenshot({ path: `test-results/menu-${info.project.name}.png` });
  await page.keyboard.press("Escape");
  await expect(page.locator("#account-menu")).toHaveCount(0);
  await menu.click();
  await page.getByRole("link", { name: "Admin panel" }).click();
  await expect(page.getByRole("heading", { name: "Admin overview" })).toBeVisible();
  await expect(page.locator("#account-menu")).toHaveCount(0);
  await menu.click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/settings/profile");
  await expect(page).toHaveURL(/\/login/);
});

test("normal members see no Admin link", async ({ page }) => {
  await signIn(page, "bilal-builds@sample.test");
  await page.getByRole("button", { name: /Account menu for/ }).click();
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin panel" })).toHaveCount(0);
});

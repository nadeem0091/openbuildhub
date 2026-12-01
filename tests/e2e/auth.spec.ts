import { expect, test, type Page } from "@playwright/test";

/**
 * Phase 1 "done when": sign up → verify email → log in → edit profile → sign out.
 * Uses the local Supabase stack. Emails are read from the local test inbox
 * (Mailpit, http://127.0.0.1:54324), so no real email is sent.
 */
const INBOX = "http://127.0.0.1:54324/api/v1";

async function latestLinkFor(email: string, page: Page) {
  // Poll the test inbox until the email arrives, then pull the first auth link out of it.
  for (let i = 0; i < 30; i++) {
    const list = await (await page.request.get(`${INBOX}/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    const msg = list.messages?.[0];
    if (msg) {
      const full = await (await page.request.get(`${INBOX}/message/${msg.ID}`)).json();
      const body: string = full.HTML || full.Text || "";
      const link = body.match(/https?:\/\/[^"'\s<>]+\/auth\/v1\/verify[^"'\s<>]*/)?.[0];
      if (link) return link.replace(/&amp;/g, "&");
    }
    await page.waitForTimeout(1000);
  }
  throw new Error(`No auth email for ${email}`);
}

/** Scroll the button into view first (like a person would), then click it. */
async function press(page: Page, name: string) {
  const button = page.getByRole("button", { name, exact: true });
  await button.scrollIntoViewIfNeeded();
  await button.click();
}

/** The form's own message (Next.js also has a hidden role="alert" route announcer). */
const formAlert = (page: Page) => page.locator('form [role="alert"]');

async function passCaptcha(page: Page) {
  // Only when the Turnstile bot check is switched on (it is off for now).
  // Cloudflare's test site key passes automatically; wait until it has filled the token.
  const token = page.locator('input[name="captcha"]');
  if ((await token.count()) === 0) return;
  await expect(token).not.toHaveValue("", { timeout: 20_000 });
}

test("sign up, verify email, sign in, edit profile, sign out", async ({ page }, info) => {
  const id = `${Date.now().toString(36)}${info.project.name.slice(0, 1)}`;
  const email = `e2e-${id}@example.test`;
  const username = `e2e-${id}`;
  const password = "test-pass-123";

  // 1. Sign up
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("E2E Tester");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await passCaptcha(page);
  await press(page, "Create account");
  await expect(page).toHaveURL(/\/auth\/verify-email/);
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  // 2. Signing in before confirming is refused with a clear message
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await passCaptcha(page);
  await press(page, "Sign in");
  await expect(formAlert(page)).toContainText("Confirm your email first");

  // 3. Open the confirmation link from the test inbox → lands signed in on profile settings
  await page.goto(await latestLinkFor(email, page));
  await expect(page).toHaveURL(/\/settings\/profile/);
  await expect(page.getByLabel("Username")).toHaveValue(username);

  // 4. Edit the profile
  await page.getByLabel("Short bio").fill("I test things so others don't have to.");
  await page.getByLabel("Skills").fill("Testing, Playwright");
  await press(page, "Save profile");
  await expect(page.locator('form [role="status"]')).toContainText("Profile saved");

  // 5. A bad website URL is rejected with a field error
  await page.getByLabel("Website").fill("http://not-https.example");
  await press(page, "Save profile");
  await expect(page.getByText("Must start with https://")).toBeVisible();

  // 6. Sign out everywhere → settings now redirect to sign in
  await page.goto("/settings/account");
  await press(page, "Sign out everywhere");
  await expect(page).toHaveURL("/");
  await page.goto("/settings/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fsettings%2Fprofile/);

  // 7. Sign in again with the password
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await passCaptcha(page);
  await press(page, "Sign in");
  await expect(page).toHaveURL(/\/settings\/profile/);
  await expect(page.getByLabel("Short bio")).toHaveValue("I test things so others don't have to.");
});

test("wrong password shows a plain error and no account details", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("nobody@example.test");
  await page.getByLabel("Password").fill("wrong-pass-1");
  await passCaptcha(page);
  await press(page, "Sign in");
  await expect(formAlert(page)).toContainText("don't match an account");
});

test("signed-out visitors cannot open settings", async ({ page }) => {
  await page.goto("/settings/account");
  await expect(page).toHaveURL(/\/login/);
});

test("Continue with Google goes to Google's sign-in page with our app's key", async ({ page }) => {
  await page.goto("/login");
  await press(page, "Continue with Google");
  // We stop at Google's page: signing in to a real Google account is the person's own step.
  await page.waitForURL(/accounts\.google\.com/, { timeout: 60_000 });
  const url = new URL(page.url());
  const clientId = url.searchParams.get("client_id") ?? new URL(url.searchParams.get("continue") ?? "https://x").searchParams.get("client_id");
  expect(clientId).toMatch(/\.apps\.googleusercontent\.com$/);
});

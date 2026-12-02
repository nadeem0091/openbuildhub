import { execFileSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Phase 4 "done when": the full idea → product loop works.
 * Someone posts an idea (after a duplicate warning) → another person upvotes and proposes →
 * the owner chooses the builder → the builder posts progress with a beta link → links the
 * published software → the idea is built. Plus a comment.
 * Uses the LOCAL sample accounts from supabase/seed.sql.
 */
const PASSWORD = "sample-pass-123";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  const btn = page.getByRole("button", { name: "Sign in", exact: true });
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page).toHaveURL(/\/settings\/profile/);
}

async function as(browser: Browser, email: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await signIn(page, email);
  return { page, close: () => ctx.close() };
}

test.describe.configure({ mode: "serial" });

// Daily idea limits: age the local test accounts' earlier ideas so reruns work.
test.beforeAll(() => {
  execFileSync("docker", ["exec", "supabase_db_openbuildhub", "psql", "-U", "postgres", "-qc",
    "update public.ideas set created_at = created_at - interval '2 days' where creator_id = (select id from public.profiles where username = 'sana-teaches') and created_at > now() - interval '1 day'"]);
});

const title = `School fee reminder app ${Date.now().toString(36)}`;

test("an idea goes from posted to built software", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough: it writes to the database");

  // 1. the owner posts, after seeing the duplicate warning
  const owner = await as(browser, "sana-teaches@sample.test");
  await owner.page.goto("/ideas/new");
  await owner.page.locator("#title").fill("Token number display for clinics");
  await expect(owner.page.getByText("Similar ideas already exist")).toBeVisible();
  await expect(owner.page.getByRole("link", { name: /Token number display for small clinics/ })).toBeVisible();
  await owner.page.locator("#title").fill(title);
  await owner.page.locator("#problem").fill("Parents forget fee dates and the school office calls everyone by hand every month.");
  await owner.page.locator("#wants").fill("An Android app that reminds parents before the fee date.");
  await owner.page.getByLabel("Must-have feature 1").fill("Reminder 3 days before");
  await owner.page.getByRole("button", { name: "Android", exact: true }).click();
  await owner.page.getByRole("button", { name: "Post idea" }).click();
  await expect(owner.page).toHaveURL(/\/ideas\/school-fee-reminder-app-/);
  await expect(owner.page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const url = new URL(owner.page.url()).pathname;

  // 2. a maker upvotes and proposes
  const maker = await as(browser, "bilal-builds@sample.test");
  await maker.page.goto(url);
  await maker.page.getByRole("button", { name: "I want this too" }).click();
  await expect(maker.page.getByRole("button", { name: "You want this" })).toBeVisible();
  await maker.page.getByRole("tab", { name: /Proposals/ }).click();
  await maker.page.getByLabel("How would you build it?").fill("A small Kotlin app with local reminders, no internet needed.");
  await maker.page.getByLabel("Tools / stack").fill("Kotlin + WorkManager");
  await maker.page.getByLabel("Time estimate").fill("3 weeks");
  await maker.page.getByRole("button", { name: "Send proposal" }).click();
  await expect(maker.page.getByText("Saved. The idea owner will see it.")).toBeVisible();

  // 3. the owner chooses the builder (after the ownership note)
  await owner.page.reload();
  await owner.page.getByRole("tab", { name: /Proposals/ }).click();
  await owner.page.getByRole("button", { name: "Choose Bilal Ahmed" }).click();
  await expect(owner.page.getByText(/Choosing a builder gives no rights/)).toBeVisible();
  await owner.page.getByRole("button", { name: "Yes, choose Bilal Ahmed" }).click();
  await expect(owner.page.getByText("Selected by the idea owner")).toBeVisible();
  await owner.close();

  // 4. the builder posts progress with a beta link, then links the published software
  await maker.page.reload();
  await maker.page.getByRole("tab", { name: "Build room" }).click();
  await maker.page.getByLabel("What did you finish?").fill("Reminders work offline. Please test the beta.");
  await maker.page.getByLabel("Beta link (optional)").fill("https://example.com/fee-reminder-beta");
  await maker.page.getByRole("button", { name: "Post update" }).click();
  await expect(maker.page.getByRole("link", { name: "Try the beta" })).toBeVisible();
  await maker.page.getByLabel("Finished? Link the published software").selectOption({ label: "Pocket Attendance" });
  await maker.page.getByRole("button", { name: "Mark as built" }).click();
  await expect(maker.page.getByText("Built and released")).toBeVisible();
  await maker.close();

  // 5. anyone can comment, and the idea is on the Wall of built ideas
  const visitor = await as(browser, "mira-dev@sample.test");
  await visitor.page.goto(url);
  await visitor.page.getByLabel("Your comment").fill("Our school needs this too!");
  await visitor.page.getByRole("button", { name: "Post comment" }).click();
  await expect(visitor.page.getByText("Our school needs this too!")).toBeVisible();
  await visitor.page.goto("/ideas/built");
  await expect(visitor.page.getByText(title)).toBeVisible();
  await visitor.close();
});

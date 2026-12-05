import { test, expect, type Page, type TestInfo } from "@playwright/test";

const accounts = {
  admin: { email: "admin@restaurant.id", password: "admin123", role: "ADMIN" },
  waiter: { email: "waiter@restaurant.id", password: "waiter123", role: "WAITER" },
  chef: { email: "chef@restaurant.id", password: "chef1234", role: "CHEF" },
  cashier: { email: "cashier@restaurant.id", password: "cashier123", role: "CASHIER" }
} as const;

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.afterEach(async ({ page }, testInfo: TestInfo) => {
  const screenshotPath = testInfo.outputPath("screenshots", `${testInfo.title.replace(/[^a-z0-9-_]+/gi, "-")}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true, animations: "disabled" }).catch(() => undefined);
  await testInfo.attach("final-page-screenshot", { path: screenshotPath, contentType: "image/png" }).catch(() => undefined);
});

test("login rejects incorrect credentials", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(accounts.admin.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toContainText(/incorrect/i);
  await expect(page).toHaveURL(/\/login$/);
});

for (const [role, account] of Object.entries(accounts)) {
  test(`${role} can sign in and see the dashboard`, async ({ page }) => {
    await signIn(page, account);
    await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
    await expect(page.getByText(account.role, { exact: true })).toBeVisible();
  });
}

test("admin can open table management and sees the create form", async ({ page }) => {
  await signIn(page, accounts.admin);
  await page.getByRole("link", { name: "Manage Tables" }).click();
  await expect(page.getByRole("heading", { name: "Table management" })).toBeVisible();
  await expect(page.getByLabel("Table number")).toBeVisible();
  await expect(page.getByLabel("Seat capacity")).toBeVisible();
});

test("admin can open menu management and sees the create form", async ({ page }) => {
  await signIn(page, accounts.admin);
  await page.getByRole("link", { name: "Manage Menu" }).click();
  await expect(page.getByRole("heading", { name: "Manage menu" })).toBeVisible();
  await expect(page.getByLabel("Menu name")).toBeVisible();
  await expect(page.getByLabel("Category")).toBeVisible();
  await expect(page.getByLabel("Price (IDR)")).toBeVisible();
});

test("waiter can open the order page and sees the order form", async ({ page }) => {
  await signIn(page, accounts.waiter);
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(page.getByRole("heading", { name: "Table orders" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Create an order" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to kitchen" })).toBeVisible();
});

test("chef can open the kitchen queue", async ({ page }) => {
  await signIn(page, accounts.chef);
  await page.getByRole("link", { name: "Kitchen" }).click();
  await expect(page.getByRole("heading", { name: "Order queue" })).toBeVisible();
});

test("cashier can open payments", async ({ page }) => {
  await signIn(page, accounts.cashier);
  await page.getByRole("link", { name: "Payments" }).click();
  await expect(page.getByRole("heading", { name: "Payments" })).toBeVisible();
});

test("admin can open sales reports", async ({ page }) => {
  await signIn(page, accounts.admin);
  await page.getByRole("link", { name: "Reports" }).click();
  await expect(page.getByRole("heading", { name: "Sales report" })).toBeVisible();
});

test("waiter does not see admin-only navigation", async ({ page }) => {
  await signIn(page, accounts.waiter);
  await expect(page.getByRole("link", { name: "Manage Menu" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Manage Tables" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Reports" })).toHaveCount(0);
});

test("logout returns the user to the login page", async ({ page }) => {
  await signIn(page, accounts.admin);
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in to your account" })).toBeVisible();
});

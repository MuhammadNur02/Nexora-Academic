import { expect, test } from "@playwright/test";

test("halaman utama = landing publik berbahasa Indonesia, CTA ke login", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page).toHaveTitle(/Nexora Academic — Portal Akademik/);
  await page.getByRole("link", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page).toHaveTitle(/Masuk · Nexora Academic/);
});

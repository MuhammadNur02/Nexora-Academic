import { expect, type Page } from "@playwright/test";

export const DEMO_PASSWORD = process.env.DEMO_PASSWORD;

export const DEMO = {
  rina: "mahasiswa.demo@nexora.ac.id",
  bima: "mahasiswa2.demo@nexora.ac.id",
  dosen: "dosen.demo@nexora.ac.id",
  admin: "admin.demo@nexora.ac.id",
} as const;

/** Login lewat form (menunggu hydrate agar submit lewat Server Action, bukan POST native). */
export async function login(page: Page, email: string, password = DEMO_PASSWORD ?? "", next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  // Login (Server Action + Supabase Auth lokal) bisa lambat saat mesin sibuk
  await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
}

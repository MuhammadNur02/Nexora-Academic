import { expect, test, type Page } from "@playwright/test";

import { cleanupAttendanceSessions, E2E_TOKENS, setupAttendanceSessions } from "./helpers/db";

/** T4.6.5 — check-in: token salah, kedaluwarsa, sukses, duplikat. Akun: Rina. */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(
  !PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });

test.beforeAll(setupAttendanceSessions);
test.afterAll(cleanupAttendanceSessions);

async function enterCode(page: Page, code: string) {
  const input = page.getByLabel("Kode absensi 6 karakter");
  // Tunggu percobaan sebelumnya benar-benar selesai (input aktif & sudah dikosongkan),
  // agar isian baru tidak tertimpa reset dari hasil sebelumnya.
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("");
  await input.fill(code); // onComplete → kirim otomatis
}

test("check-in absensi: salah, kedaluwarsa, sukses, duplikat", async ({ page }) => {
  await page.goto("/login?next=/mahasiswa/absensi");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  // pathname, bukan regex akhir-URL: "/login?next=/mahasiswa/absensi" juga berakhiran sama
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/absensi");

  // Banner sesi terbuka tampil dari data nyata
  await expect(page.getByRole("region", { name: "Sesi absensi dibuka" })).toContainText("Pertemuan 15");
  await page.getByRole("link", { name: "Check-in sekarang" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/absensi/check-in");
  await page.waitForLoadState("networkidle");

  await enterCode(page, "ZZZZZZ");
  await expect(page.getByRole("alert").filter({ hasText: "Kode tidak valid" })).toBeVisible();

  await enterCode(page, E2E_TOKENS.expired.toLowerCase());
  await expect(page.getByRole("alert").filter({ hasText: "Sesi sudah berakhir" })).toBeVisible();

  await enterCode(page, E2E_TOKENS.open.toLowerCase());
  await expect(page.getByRole("status").filter({ hasText: "Kehadiran tercatat" })).toContainText(
    "Pertemuan ke-15",
  );

  // Duplikat: kembali ke form, kirim token yang sama
  await page.goto("/mahasiswa/absensi/check-in");
  await page.waitForLoadState("networkidle");
  await enterCode(page, E2E_TOKENS.open);
  await expect(page.getByRole("alert").filter({ hasText: "sudah tercatat hadir" })).toBeVisible();

  // Rekap ikut berubah: banner hilang karena sudah check-in
  await page.goto("/mahasiswa/absensi");
  await expect(page.getByRole("region", { name: "Sesi absensi dibuka" })).toHaveCount(0);
});

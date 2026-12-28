import { expect, test } from "@playwright/test";

import { activeKrsOf, RINA_ID } from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T4.2.9–T4.2.10 — PDF KRS (hanya approved, akses dibatasi RLS) & riwayat KRS. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

test("mahasiswa mengunduh PDF KRS yang disetujui & melihat riwayat", async ({ page }) => {
  const krs = await activeKrsOf(RINA_ID);
  expect(krs?.status).toBe("approved");

  await login(page, DEMO.rina);
  await page.goto("/mahasiswa/krs");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Unduh KRS (PDF)" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^KRS-2454010001-20261\.pdf$/);
  const res = await page.request.get(`/api/krs/${krs?.id}/pdf`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/pdf");
  expect((await res.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.getByRole("link", { name: "Riwayat" }).click();
  await expect(page).toHaveURL(/\/mahasiswa\/krs\/riwayat$/);
  await expect(page.getByRole("heading", { level: 1, name: "Riwayat KRS" })).toBeVisible();
  // Semester berjalan + semester-semester sebelumnya
  const current = page.locator("summary").filter({ hasText: "Semester Ganjil 2026/2027" });
  await expect(current).toBeVisible();
  await expect(page.locator("summary").filter({ hasText: "Semester Ganjil 2024/2025" })).toBeVisible();
  // Rincian bisa dibuka & berisi tabel kelas
  await current.click();
  await expect(page.getByRole("table", { name: "Kelas KRS Semester Ganjil 2026/2027" })).toBeVisible();
});

test("PDF KRS: tanpa sesi 401, KRS orang lain 404, id tidak valid 404", async ({ page, request }) => {
  const krs = await activeKrsOf(RINA_ID);
  expect((await request.get(`/api/krs/${krs?.id}/pdf`)).status()).toBe(401);

  await login(page, DEMO.bima);
  expect((await page.request.get(`/api/krs/${krs?.id}/pdf`)).status()).toBe(404);
  expect((await page.request.get(`/api/krs/bukan-uuid/pdf`)).status()).toBe(404);
});

test("dosen wali boleh mencetak KRS mahasiswa bimbingannya", async ({ page }) => {
  const krs = await activeKrsOf(RINA_ID);
  await login(page, DEMO.dosen);
  const res = await page.request.get(`/api/krs/${krs?.id}/pdf`);
  expect(res.status()).toBe(200);
});

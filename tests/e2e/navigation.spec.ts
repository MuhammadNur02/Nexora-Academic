import { expect, test, type Page } from "@playwright/test";

import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T3.6.5 command palette & T3.6.6 landing publik. */
test.describe.configure({ timeout: 120_000 });

/** Header di-stream & di-hydrate belakangan (PPR): ulangi Ctrl+K sampai listener terpasang. */
async function openPalette(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Cari" });
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  return dialog;
}

test("landing publik: hero, fitur, CTA login; tanpa error konsol", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Kelola studi Anda dalam satu portal." }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Absensi kode QR" })).toBeVisible();
  await page.getByRole("link", { name: "Masuk dengan akun kampus" }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(errors).toEqual([]);
});

test.describe("dengan sesi", () => {
  test.skip(!DEMO_PASSWORD, "butuh DEMO_PASSWORD");

  test("mahasiswa: / → dashboard; Ctrl+K cari kelas lalu buka", async ({ page }) => {
    await login(page, DEMO.rina);
    await page.goto("/");
    await expect(page).toHaveURL(/\/mahasiswa$/);

    const dialog = await openPalette(page);
    const input = dialog.getByRole("combobox", { name: "Cari halaman, kelas, atau tugas" });
    await input.fill("E-Learning");
    await dialog.getByRole("option", { name: /^E-Learning dan LMS PIF505 · Kelas A/ }).click();
    await expect(page).toHaveURL(/\/mahasiswa\/perkuliahan\/[0-9a-f-]{36}$/);

    // Navigasi halaman per peran: tidak ada menu dosen/admin
    await page.getByRole("button", { name: /^Cari/ }).first().click();
    await dialog.getByRole("combobox").fill("Pengguna");
    await expect(dialog.getByRole("option", { name: "Pengguna", exact: true })).toHaveCount(0);
    await dialog.getByRole("combobox").fill("zzzqqq");
    await expect(dialog.getByText("Tidak ada hasil.")).toBeVisible();
    await dialog.getByRole("combobox").fill("KHS");
    await dialog.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/mahasiswa\/khs$/);
  });

  test("dosen: palette memuat tugas kelas yang diampu", async ({ page }) => {
    await login(page, DEMO.dosen);
    const dialog = await openPalette(page);
    await dialog.getByRole("combobox").fill("Proyek Akhir Basis");
    const opt = dialog.getByRole("option", { name: /Proyek Akhir: Basis Data/ }).first();
    await expect(opt).toBeVisible();
    await opt.click();
    await expect(page).toHaveURL(/\/dosen\/kelas\/[0-9a-f-]{36}\/tugas\/[0-9a-f-]{36}$/);
  });
});

import { expect, test } from "@playwright/test";

import { resetBimaKrs } from "./helpers/db";

/** T4.2.11 — isi KRS bermasalah (ditolak) → perbaiki → ajukan. Akun: Bima (belum punya KRS). */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(
  !PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });

test.beforeAll(async () => {
  await resetBimaKrs();
});

test("mahasiswa mengisi KRS: duplikat MK ditolak, setelah diperbaiki bisa diajukan", async ({ page }) => {
  await page.goto("/login?next=/mahasiswa/krs");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa2.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/krs");

  await page.getByRole("button", { name: "Mulai isi KRS" }).click();
  await expect(page.getByRole("radio", { name: "Smt 3" })).toBeChecked();

  await page.getByRole("button", { name: "Ambil Basis Data kelas A" }).click();
  await expect(page.getByRole("button", { name: "Batalkan Basis Data kelas A" })).toBeVisible();
  await page.getByRole("button", { name: "Ambil Basis Data kelas B" }).click();
  await expect(page.getByRole("button", { name: "Batalkan Basis Data kelas B" })).toBeVisible();

  const summary = page.getByRole("complementary", { name: "Ringkasan KRS" });
  await expect(summary.getByText("Basis Data dipilih di dua kelas")).toBeVisible();
  await expect(summary.getByRole("button", { name: "Ajukan KRS" })).toBeDisabled();

  // Perbaiki: batalkan kelas B, tambah MK lain
  await page.getByRole("button", { name: "Batalkan Basis Data kelas B" }).click();
  await expect(page.getByRole("button", { name: "Ambil Basis Data kelas B" })).toBeVisible();
  await page.getByRole("button", { name: "Ambil Pemrograman Web kelas A" }).click();
  await expect(page.getByRole("button", { name: "Batalkan Pemrograman Web kelas A" })).toBeVisible();
  await expect(summary.getByText("dipilih di dua kelas")).toHaveCount(0);

  // Data tersimpan di server (bukan hanya optimistic)
  await page.reload();
  await expect(page.getByRole("button", { name: "Batalkan Pemrograman Web kelas A" })).toBeVisible();

  await summary.getByRole("button", { name: "Ajukan KRS" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Ajukan" }).click();
  await expect(summary.getByText("Menunggu persetujuan")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ambil / })).toHaveCount(0);
});

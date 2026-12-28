import { expect, test } from "@playwright/test";

import {
  classNotEnrolledByRina,
  cleanupE2eMaterial,
  E2E_MATERIAL_TITLE,
  setupE2eMaterial,
} from "./helpers/db";

/** T4.4 — daftar kelas, detail, pertemuan (signed URL PDF, tautan, prev/next), akses kelas lain ditolak. */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(
  !PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });

let fixture: { classId: string; meeting: number };
test.beforeAll(async () => {
  fixture = await setupE2eMaterial();
});
test.afterAll(cleanupE2eMaterial);

test("perkuliahan: kelas → silabus → materi pertemuan", async ({ page }) => {
  await page.goto("/login?next=/mahasiswa/perkuliahan");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/perkuliahan");

  // Daftar kelas + progres
  await expect(page.getByRole("progressbar", { name: /E-Learning dan LMS/ })).toBeVisible();
  await page.getByRole("link", { name: /PIF505.*E-Learning dan LMS/ }).click();
  await expect(page).toHaveURL((u) => u.pathname === `/mahasiswa/perkuliahan/${fixture.classId}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E-Learning dan LMS");
  await expect(page.getByRole("region", { name: "Silabus" }).getByRole("listitem")).toHaveCount(16);
  await expect(page.getByRole("link", { name: `Pertemuan ${fixture.meeting}, ada materi` })).toBeVisible();

  // Pertemuan 1: materi tautan (seed) + navigasi berikutnya
  await page.getByRole("region", { name: "Silabus" }).getByRole("link").first().click();
  await expect(page).toHaveURL((u) => u.pathname.endsWith("/pertemuan/1"));
  const link = page.getByRole("link", { name: /Buka tautan/ }).first();
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(page.getByRole("link", { name: "Pertemuan 0" })).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Navigasi pertemuan" })
    .getByRole("link", { name: "Pertemuan 2" })
    .click();
  await expect(page).toHaveURL((u) => u.pathname.endsWith("/pertemuan/2"));

  // Pertemuan berisi PDF di Storage → pratinjau via signed URL
  await page.getByRole("link", { name: `Pertemuan ${fixture.meeting}, ada materi` }).click();
  await expect(page.getByRole("heading", { name: E2E_MATERIAL_TITLE })).toBeVisible();
  await page.getByRole("button", { name: "Lihat PDF" }).click();
  const frame = page.locator(`iframe[title="Pratinjau ${E2E_MATERIAL_TITLE}"]`);
  await expect(frame).toBeVisible();
  const src = await frame.getAttribute("src");
  expect(src).toMatch(/\/storage\/v1\/object\/sign\/materials\/.+token=/);
  const res = await page.request.get(src ?? "");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/pdf");
  await expect(page.getByRole("link", { name: "Unduh" })).toHaveAttribute("href", /download=/);

  // Pertemuan kosong menampilkan empty state, bukan error
  await page.goto(`/mahasiswa/perkuliahan/${fixture.classId}/pertemuan/16`);
  await expect(page.getByText("Belum ada materi")).toBeVisible();
});

test("kelas yang tidak diikuti → 404", async ({ page }) => {
  const other = await classNotEnrolledByRina();
  await page.goto("/login?next=/mahasiswa/perkuliahan");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/perkuliahan");

  // Halaman di-stream (PPR): status awal 200, lalu UI not-found + meta noindex (lihat docs not-found.md)
  for (const path of [
    `/mahasiswa/perkuliahan/${other.id}`,
    `/mahasiswa/perkuliahan/${other.id}/pertemuan/1`,
    `/mahasiswa/perkuliahan/${fixture.classId}/pertemuan/17`,
  ]) {
    await page.goto(path);
    await expect(page.getByText("Halaman tidak ditemukan")).toBeVisible();
    await expect(page.locator(`meta[name="robots"][content="noindex"]`).first()).toBeAttached();
    await expect(page.getByText(other.courseName)).toHaveCount(0);
  }
});

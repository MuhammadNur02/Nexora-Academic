import { expect, test, type Page } from "@playwright/test";

import { activePeriodCode, cleanupAdminArtifacts, E2E_ADMIN, profileByEmail } from "./helpers/db";
import { pickOption } from "./helpers/select";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T5.7 — Admin Akademik: periode, prodi, mata kuliah + silabus, kelas (bentrok), pengguna (single & CSV), pengumuman. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

test.beforeAll(cleanupAdminArtifacts);
test.afterAll(cleanupAdminArtifacts);

async function open(page: Page, path: string, heading: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test("non-admin tidak bisa membuka halaman admin", async ({ page }) => {
  await login(page, DEMO.dosen);
  await page.goto("/admin/pengguna");
  await expect(page.getByRole("heading", { level: 1, name: "Pengguna" })).toHaveCount(0);
});

test("periode: buat, jadikan aktif, kembalikan, hapus", async ({ page }) => {
  await login(page, DEMO.admin);
  await open(page, "/admin/periode", "Periode Akademik");
  await page.getByRole("button", { name: "Tambah periode" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Kode").fill(E2E_ADMIN.period);
  await d.getByLabel("Tahun akademik").fill("2026/2027");
  await pickOption(d, "Semester", "Pendek");
  await d.getByLabel("Nama").fill("Semester Pendek E2E");
  await d.getByLabel("Mulai kuliah").fill("2027-07-10");
  await d.getByLabel("Selesai kuliah").fill("2027-07-01");
  await d.getByLabel("KRS dibuka (WIB)").fill("2027-07-01T08:00");
  await d.getByLabel("KRS ditutup (WIB)").fill("2027-07-05T23:59");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(d.getByText("Tanggal selesai harus setelah tanggal mulai")).toBeVisible();
  await d.getByLabel("Selesai kuliah").fill("2027-08-31");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(d).toBeHidden();
  await expect(page.locator("p", { hasText: "Semester Pendek E2E" })).toBeVisible();

  await page.getByRole("button", { name: "Jadikan aktif Semester Pendek E2E" }).click();
  await expect.poll(activePeriodCode).toBe(E2E_ADMIN.period);
  await page.getByRole("button", { name: "Jadikan aktif Semester Ganjil 2026/2027" }).click();
  await expect.poll(activePeriodCode).toBe("20261");

  await page.getByRole("button", { name: "Hapus Semester Pendek E2E" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
  await expect(page.locator("p", { hasText: "Semester Pendek E2E" })).toHaveCount(0);
});

test("fakultas & prodi: tambah lalu hapus", async ({ page }) => {
  await login(page, DEMO.admin);
  await open(page, "/admin/prodi", "Fakultas & Program Studi");
  await page.getByRole("button", { name: "Tambah fakultas" }).click();
  let d = page.getByRole("dialog");
  await d.getByLabel("Kode").fill(E2E_ADMIN.faculty);
  await d.getByLabel("Nama fakultas").fill("Fakultas Uji E2E");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("heading", { name: /Fakultas Uji E2E/ })).toBeVisible();

  await page.getByRole("button", { name: "Prodi di Fakultas Uji E2E" }).click();
  d = page.getByRole("dialog");
  await d.getByLabel("Kode").fill(E2E_ADMIN.program);
  await d.getByLabel("Nama program studi").fill("Prodi Uji E2E");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("cell", { name: "Prodi Uji E2E", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Hapus Prodi Uji E2E" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("cell", { name: "Prodi Uji E2E", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Hapus Fakultas Uji E2E" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("heading", { name: /Fakultas Uji E2E/ })).toHaveCount(0);
});

test("mata kuliah + silabus, kelas dengan validasi bentrok", async ({ page }) => {
  await login(page, DEMO.admin);
  await open(page, "/admin/mata-kuliah", "Mata Kuliah");
  await page.getByRole("button", { name: "Tambah mata kuliah" }).click();
  const d = page.getByRole("dialog");
  await pickOption(d, "Program studi", "PIF · S1 Pendidikan Informatika");
  await d.getByLabel("Kode").fill(E2E_ADMIN.course);
  await d.getByLabel("SKS").fill("2");
  await d.getByLabel("Nama mata kuliah").fill("Uji Kurikulum E2E");
  await d.getByLabel(/Silabus/).fill("Pengantar\nKonsep dasar\nStudi kasus");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(d).toBeHidden();
  const row = page.getByRole("row", { name: /EUJ901/ });
  await expect(row).toContainText("3/16 topik");

  await open(page, "/admin/kelas", "Penawaran Kelas");
  // Bentrok ruang dengan kelas seed (Lab Komputer 1, Senin 10:15–12:45)
  await page.getByRole("button", { name: "Tambah kelas" }).click();
  const k = page.getByRole("dialog");
  await pickOption(k, "Mata kuliah", "EUJ901 · Uji Kurikulum E2E (2 SKS)");
  await pickOption(k, "Dosen pengampu", "Dewi Anggraini, S.S., M.Hum.");
  await k.getByLabel("Kelas", { exact: true }).fill("A");
  await pickOption(k, "Hari", "Senin");
  await k.getByLabel("Mulai").fill("11:00");
  await k.getByLabel("Selesai").fill("12:00");
  await k.getByLabel("Ruang").fill("lab komputer 1");
  await k.getByRole("button", { name: "Simpan" }).click();
  await expect(k.getByRole("alert")).toContainText("Bentrok ruang");

  await pickOption(k, "Hari", "Sabtu");
  await k.getByLabel("Mulai").fill("19:00");
  await k.getByLabel("Selesai").fill("20:00");
  await k.getByLabel("Ruang").fill("Ruang Uji E2E");
  await k.getByRole("button", { name: "Simpan" }).click();
  await expect(k).toBeHidden();
  await expect(page.getByRole("row", { name: /EUJ901/ })).toContainText("Ruang Uji E2E");
});

test("pengguna: buat akun (login dengan password sementara) & impor CSV", async ({ page, browser }) => {
  await login(page, DEMO.admin);
  await open(page, "/admin/pengguna", "Pengguna");
  const email = `${E2E_ADMIN.emailPrefix}single@nexora.ac.id`;
  await page.getByRole("button", { name: "Tambah pengguna" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Nama lengkap").fill("Mahasiswa Uji Admin");
  await d.getByLabel("Email kampus").fill(email);
  await d.getByLabel("NIM").fill("12");
  await d.getByRole("button", { name: "Buat akun" }).click();
  await expect(d.getByText("NIM 8–15 digit")).toBeVisible();
  await d.getByLabel("NIM").fill("2699010001");
  await pickOption(d, "Program studi", "PIF · Pendidikan Informatika");
  await pickOption(d, "Dosen wali", "Dr. Arif Wicaksono, M.Kom.");
  await d.getByRole("button", { name: "Buat akun" }).click();

  const creds = page.getByRole("dialog", { name: "Password sementara" });
  await expect(creds).toBeVisible();
  const password = (await creds.getByTestId("temp-password").textContent()) ?? "";
  expect(password).toHaveLength(14);
  await creds.getByRole("button", { name: "Selesai" }).click();
  const prof = await profileByEmail(email);
  expect(prof).toMatchObject({
    role: "mahasiswa",
    nim: "2699010001",
    advisor_id: "00000000-0000-4000-8000-0000000000d1",
  });

  const ctx = await browser.newContext();
  const sp = await ctx.newPage();
  await login(sp, email, password);
  await expect(sp).toHaveURL(/\/mahasiswa/);
  await ctx.close();

  // Impor CSV: 1 baris valid + 1 baris dengan prodi tak dikenal → impor diblokir sampai diperbaiki
  await page.getByRole("button", { name: "Impor CSV" }).click();
  const imp = page.getByRole("dialog");
  const input = imp.getByLabel("Pilih file CSV pengguna");
  const header = "role,nama,email,nim,nidn,prodi,dosen_wali,angkatan,semester";
  await input.setInputFiles({
    name: "salah.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `${header}\nmahasiswa,Uji CSV,${E2E_ADMIN.emailPrefix}csv@nexora.ac.id,2699010002,,XXX,,2026,1\n`,
    ),
  });
  await expect(imp.getByRole("alert")).toContainText("Kode prodi XXX");
  await expect(imp.getByRole("button", { name: /^Buat/ })).toBeDisabled();
  await input.setInputFiles({
    name: "benar.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `${header}\nmahasiswa,Uji CSV,${E2E_ADMIN.emailPrefix}csv@nexora.ac.id,2699010002,,PIF,dosen.demo@nexora.ac.id,2026,1\n`,
    ),
  });
  await imp.getByRole("button", { name: "Buat 1 akun" }).click();
  await expect(page.getByRole("dialog", { name: "Password sementara" })).toBeVisible();
  expect(await profileByEmail(`${E2E_ADMIN.emailPrefix}csv@nexora.ac.id`)).toMatchObject({
    nim: "2699010002",
  });
});

test("pengumuman kampus hanya untuk audiens dosen tidak terlihat mahasiswa", async ({ page, browser }) => {
  await login(page, DEMO.admin);
  await open(page, "/admin/pengumuman", "Pengumuman Kampus");
  await page.getByRole("button", { name: "Buat pengumuman" }).click();
  const d = page.getByRole("dialog");
  const title = `${E2E_ADMIN.announcement} Dosen`;
  await d.getByLabel("Judul").fill(title);
  await pickOption(d, "Audiens", "Dosen");
  await d.locator("#ca-body").fill("Rapat dosen **Jumat** pukul 13.00.");
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  const lect = await browser.newContext();
  const lp = await lect.newPage();
  await login(lp, DEMO.dosen);
  await lp.goto("/pengumuman?jenis=kampus");
  await expect(lp.getByText(title)).toBeVisible();
  await lect.close();

  const stud = await browser.newContext();
  const sp = await stud.newPage();
  await login(sp, DEMO.rina);
  await sp.goto("/pengumuman?jenis=kampus");
  await expect(sp.getByRole("heading", { level: 1, name: "Pengumuman" })).toBeVisible();
  await expect(sp.getByText(title)).toHaveCount(0);
  await stud.close();
});

import { expect, test } from "@playwright/test";

import { createTempUser, deleteTempUser, insertNotification, profileOf } from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T4.7.1–T4.7.4 — profil (telepon, avatar, password), pusat notifikasi realtime, pengumuman, preferensi. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

const PASS = "UjiE2E2026a";
const NEW_PASS = "UjiE2E2026b";
// PNG 1×1 valid
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

let user: { id: string; email: string };

test.beforeAll(async () => {
  user = await createTempUser("mahasiswa", PASS);
});
test.afterAll(async () => {
  if (user) await deleteTempUser(user.id);
});

test("profil: telepon, avatar, & ganti password", async ({ page }) => {
  await login(page, user.email, PASS);
  await page.goto("/profil");
  await expect(page.getByRole("heading", { level: 1, name: "Profil" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Telepon: format salah ditolak klien, format benar tersimpan
  const phone = page.getByLabel("Nomor telepon / WhatsApp");
  await phone.fill("0812abc");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText(/Gunakan 8–20 digit/)).toBeVisible();
  await phone.fill("+62 812-3456-7890");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Perubahan profil disimpan")).toBeVisible();
  await expect.poll(async () => (await profileOf(user.id)).phone).toBe("+62 812-3456-7890");

  // Nama panggilan: tersimpan (dipakai sapaan dashboard), dikosongkan → null
  await page.getByLabel("Nama panggilan").fill("Uji");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect.poll(async () => (await profileOf(user.id)).nickname).toBe("Uji");
  // Simpan sebelumnya masih me-refresh halaman → tunggu tombol selesai memuat
  await expect(page.getByRole("button", { name: "Simpan perubahan" })).not.toHaveAttribute(
    "aria-busy",
    "true",
  );
  await page.getByLabel("Nama panggilan").fill("");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect.poll(async () => (await profileOf(user.id)).nickname).toBeNull();

  // Avatar: tipe salah ditolak, PNG valid tersimpan sebagai URL publik milik sendiri, lalu dihapus
  const fileInput = page.getByLabel("Pilih foto profil");
  await fileInput.setInputFiles({ name: "x.gif", mimeType: "image/gif", buffer: PNG });
  await expect(page.getByRole("alert").filter({ hasText: "PNG, JPG, atau WebP" })).toBeVisible();
  await fileInput.setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto profil diperbarui")).toBeVisible();
  await expect
    .poll(async () => (await profileOf(user.id)).avatar_url ?? "")
    .toMatch(new RegExp(`/storage/v1/object/public/avatars/${user.id}/\\d+\\.png$`));
  const avatarUrl = (await profileOf(user.id)).avatar_url ?? "";
  expect((await page.request.get(avatarUrl)).status()).toBe(200);
  await page.getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByText("Foto profil dihapus")).toBeVisible();
  await expect.poll(async () => (await profileOf(user.id)).avatar_url).toBeNull();

  // Password: lama salah → ditolak; benar → berhasil & bisa login dengan password baru
  await page.getByLabel("Kata sandi saat ini").fill("SalahSekali1");
  await page.getByLabel("Kata sandi baru", { exact: true }).fill(NEW_PASS);
  await page.getByLabel("Ulangi kata sandi baru").fill(NEW_PASS);
  await page.getByRole("button", { name: "Ganti kata sandi" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Kata sandi saat ini salah" })).toBeVisible();
  await page.getByLabel("Kata sandi saat ini").fill(PASS);
  await page.getByRole("button", { name: "Ganti kata sandi" }).click();
  await expect(page.getByText("Kata sandi berhasil diganti")).toBeVisible();

  await page.context().clearCookies();
  await login(page, user.email, NEW_PASS);
  await expect(page).toHaveURL(/\/mahasiswa$/);
});

test("pusat notifikasi: realtime badge, filter, tandai dibaca", async ({ page }) => {
  await login(page, user.email, NEW_PASS);
  await page.goto("/notifikasi");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Belum ada notifikasi")).toBeVisible();
  const bell = page.getByRole("button", { name: /^Notifikasi/ });
  await expect(bell).toHaveAccessibleName("Notifikasi");

  // Realtime: notifikasi baru masuk tanpa reload
  await insertNotification(user.id, "Uji E2E satu", "/mahasiswa/krs");
  await insertNotification(user.id, "Uji E2E dua");
  await expect(bell).toHaveAccessibleName("Notifikasi, 2 belum dibaca", { timeout: 20_000 });
  await expect(page.getByText("Uji E2E dua")).toBeVisible({ timeout: 20_000 });

  // Tandai satu dibaca (klik baris tanpa tautan)
  await page.getByRole("button", { name: /Uji E2E dua/ }).click();
  await expect(bell).toHaveAccessibleName("Notifikasi, 1 belum dibaca");

  // Filter belum dibaca → hanya yang satu
  await page.getByRole("button", { name: "Belum dibaca", exact: true }).click();
  await expect(page.getByText("Uji E2E satu")).toBeVisible();
  await expect(page.getByText("Uji E2E dua")).toHaveCount(0);

  await page.getByRole("button", { name: "Tandai semua dibaca" }).click();
  await expect(bell).toHaveAccessibleName("Notifikasi");
  await expect(page.getByText("Tidak ada notifikasi belum dibaca")).toBeVisible();
});

test("preferensi: tema gelap & kurangi animasi tersimpan di perangkat", async ({ page }) => {
  await login(page, user.email, NEW_PASS);
  await page.goto("/profil");
  await page.waitForLoadState("networkidle");
  await page.getByRole("radio", { name: "Gelap" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("switch", { name: "Kurangi animasi" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-reduce-motion", "true");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).toHaveAttribute("data-reduce-motion", "true");
  await expect(page.getByRole("radio", { name: "Gelap" })).toHaveAttribute("aria-checked", "true");
});

test("pengumuman: audiens & filter (RLS)", async ({ page }) => {
  await login(page, DEMO.rina);
  await page.goto("/pengumuman");
  await expect(
    page.getByRole("heading", { name: "Masa Revisi KRS Semester Ganjil 2026/2027" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Proyek Akhir: Kursus Daring Mini" })).toBeVisible();
  // Audiens "dosen" tidak terlihat mahasiswa
  await expect(page.getByRole("heading", { name: "Batas Input Nilai Akhir Semester Ganjil" })).toHaveCount(0);
  // Markdown dirender (bukan mentah)
  await expect(page.getByText(/\*\*/)).toHaveCount(0);

  await page.getByRole("link", { name: "Kampus" }).click();
  await expect(page).toHaveURL(/jenis=kampus/);
  await expect(page.getByRole("heading", { name: "Proyek Akhir: Kursus Daring Mini" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Kampus" })).toHaveAttribute("aria-current", "page");

  await page.getByRole("link", { name: "Kelas saya" }).click();
  await expect(page.getByRole("heading", { name: "Proyek Akhir: Kursus Daring Mini" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Masa Revisi KRS Semester Ganjil 2026/2027" })).toHaveCount(
    0,
  );
});

test("pengumuman: dosen melihat audiens dosen", async ({ page }) => {
  await login(page, DEMO.dosen);
  await page.goto("/pengumuman?jenis=kampus");
  await expect(page.getByRole("heading", { name: "Batas Input Nilai Akhir Semester Ganjil" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Jadwal Ujian Akhir Semester Ganjil 2026/2027" }),
  ).toHaveCount(0);
});

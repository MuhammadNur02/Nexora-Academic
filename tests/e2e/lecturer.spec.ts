import { expect, test, type Page } from "@playwright/test";

import {
  adminDb,
  cleanupLecturerArtifacts,
  cleanupLecturerSession,
  e2eMaterialsOrder,
  E2E_LECTURER_PREFIX,
  insertRinaSubmission,
  rinaClassId,
  rinaGradeRow,
  rinaRecordAt16,
  RINA_ID,
  setRinaMid,
  submissionScore,
} from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** Fase 5 — alat dosen: materi, pengumuman, tugas & penilaian, gradebook, absensi, bobot. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

let classId: string;
let originalMid: number | null;

test.beforeAll(async () => {
  classId = await rinaClassId();
  originalMid = (await rinaGradeRow()).mid;
  await cleanupLecturerArtifacts();
  await cleanupLecturerSession();
});
test.afterAll(async () => {
  await cleanupLecturerArtifacts();
  await cleanupLecturerSession();
  await setRinaMid(originalMid);
});

async function openClass(page: Page, tab?: string) {
  await page.goto(`/dosen/kelas/${classId}${tab ? `/${tab}` : ""}`);
  await expect(page.getByRole("heading", { level: 1, name: "E-Learning dan LMS" })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

test("daftar kelas & materi tautan: tambah lalu hapus", async ({ page }) => {
  await login(page, DEMO.dosen);
  await page.goto("/dosen/kelas");
  await page
    .getByRole("link", { name: /E-Learning dan LMS/ })
    .first()
    .click();
  await expect(page.getByRole("navigation", { name: "Bagian kelas" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Tambah materi pertemuan 16" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Tautan / video" }).click();
  await dialog.getByLabel("URL").fill("javascript:alert(1)");
  await dialog.getByLabel("Judul").fill(`${E2E_LECTURER_PREFIX} Video`);
  await dialog.getByRole("button", { name: "Simpan tautan" }).click();
  await expect(dialog.getByRole("alert")).toContainText("http");
  await dialog.getByLabel("URL").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await dialog.getByRole("button", { name: "Simpan tautan" }).click();
  await expect(dialog).toBeHidden();
  const title = `${E2E_LECTURER_PREFIX} Video`;
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  // File PDF → Storage, lalu urutan: tautan (pertama) diturunkan ke bawah file
  const modul = `${E2E_LECTURER_PREFIX} Modul`;
  await page.getByRole("button", { name: "Tambah materi pertemuan 16" }).click();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "modul-e2e.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  await dialog.getByLabel("Judul").fill(modul);
  await dialog.getByRole("button", { name: "Unggah" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(modul, { exact: true })).toBeVisible();
  await expect.poll(async () => (await e2eMaterialsOrder()).map((m) => m.title)).toEqual([title, modul]);
  await page.getByRole("button", { name: `Turunkan ${title}` }).click();
  await expect.poll(async () => (await e2eMaterialsOrder()).map((m) => m.title)).toEqual([modul, title]);
  expect((await e2eMaterialsOrder())[0]?.storage_path).toMatch(/\.pdf$/);

  await page.getByRole("button", { name: `Hapus ${title}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByText(title, { exact: true })).toBeHidden();
});

test("pengumuman kelas → notifikasi peserta", async ({ page }) => {
  await login(page, DEMO.dosen);
  await openClass(page, "pengumuman");
  const title = `${E2E_LECTURER_PREFIX} Pengumuman`;
  await page.getByRole("button", { name: "Buat pengumuman" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Judul").fill(title);
  await dialog.locator("#ann-body").fill("Kuliah **pindah** ke Lab 2.");
  await dialog.getByRole("button", { name: "Kirim pengumuman" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator("strong", { hasText: "pindah" })).toBeVisible();

  const { count } = await adminDb()
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", RINA_ID)
    .like("title", `%${title}%`);
  expect(count).toBe(1);
});

test("tugas: buat draf, lalu nilai pengumpulan dengan panel review", async ({ page, browser }) => {
  await login(page, DEMO.dosen);
  await openClass(page, "tugas");
  await page.getByRole("link", { name: "Buat tugas" }).click();
  await page.waitForLoadState("networkidle");
  const title = `${E2E_LECTURER_PREFIX} Tugas`;

  await page.getByRole("button", { name: "Buat tugas" }).click();
  await expect(page.getByText("Judul minimal 3 karakter")).toBeVisible();

  await page.getByLabel("Judul tugas").fill(title);
  await page.locator("#asg-instructions").fill("Buat ringkasan materi pertemuan 3.");
  await page.getByLabel("Tenggat (WIB)").fill("2027-01-15T23:59");
  await page.getByLabel(/Publikasikan ke mahasiswa/).click(); // jadikan draf
  await page.getByRole("button", { name: "Buat tugas" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Draf", { exact: true })).toBeVisible();

  // Rina "mengumpulkan" (via service role) lalu tugas dipublikasikan
  const id = page.url().split("/").pop() ?? "";
  await adminDb().from("assignments").update({ is_published: true }).eq("id", id);
  await insertRinaSubmission(id);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("link", { name: "Unduh semua (ZIP)" })).toBeVisible();

  await page.getByRole("button", { name: /^Nilai .*Muhammad Nurrahman/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByTitle("Pratinjau laporan.pdf")).toBeVisible();
  await sheet.getByLabel(/^Skor/).fill("150");
  await sheet
    .getByRole("button", { name: /^Simpan/ })
    .first()
    .click();
  await expect(sheet.getByText("Skor harus angka 0–100")).toBeVisible();
  await sheet.getByLabel(/^Skor/).fill("88");
  await sheet.getByLabel(/^Feedback/).fill("Rapi.");
  await sheet.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect.poll(async () => (await submissionScore(id))?.score).toBe(88);
  await expect(page.getByText("Dinilai").first()).toBeVisible();

  // Mahasiswa melihat skor & feedback
  const student = await browser.newContext();
  const sp = await student.newPage();
  await login(sp, DEMO.rina);
  await sp.goto(`/mahasiswa/tugas/${id}`);
  await expect(sp.getByText("Rapi.")).toBeVisible();
  await expect(sp.getByText(/88/).first()).toBeVisible();
  await student.close();

  // ZIP berisi berkas mahasiswa
  const res = await page.request.get(`/api/tugas/${id}/zip`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/zip");
  expect((await res.body()).subarray(0, 2).toString()).toBe("PK");
});

test("gradebook: edit inline UTS & ekspor XLSX", async ({ page }) => {
  await login(page, DEMO.dosen);
  await openClass(page, "nilai");
  const cell = page.getByRole("textbox", { name: /^UTS Muhammad Nurrahman/ });
  await cell.click();
  await cell.fill("abc");
  await cell.press("Enter");
  await expect(cell).toHaveAttribute("aria-invalid", "true");
  await cell.fill("77,5");
  await cell.press("Enter");
  await expect.poll(async () => (await rinaGradeRow()).mid).toBe(77.5);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Ekspor XLSX" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^nilai-PIF505-A\.xlsx$/);

  // Impor CSV: baris salah dilaporkan & impor terkunci; file benar tersimpan
  await page.getByRole("button", { name: "Impor CSV" }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("Pilih file CSV nilai");
  await input.setInputFiles({
    name: "salah.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("NIM,UTS\n9999999999,80\n"),
  });
  await expect(dialog.getByRole("alert")).toContainText("bukan peserta");
  await expect(dialog.getByRole("button", { name: /^Impor/ })).toBeDisabled();
  await input.setInputFiles({
    name: "nilai.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("NIM;UTS\n2454010001;81\n"),
  });
  await dialog.getByRole("button", { name: "Impor 1 baris" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await rinaGradeRow()).mid).toBe(81);

  // Finalisasi ditolak selama ada UAS kosong (seed belum punya nilai UAS)
  await page.getByRole("button", { name: "Finalisasi nilai" }).click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText("belum memiliki nilai UTS/UAS");
  await confirm.getByRole("button", { name: "Finalisasi" }).click();
  await expect(confirm.getByText(/mahasiswa belum memiliki nilai UTS\/UAS/)).toBeVisible();
  await confirm.getByRole("button", { name: "Batal" }).click();
});

test("absensi: buka sesi, QR, check-in realtime, tutup, ubah status manual", async ({ page, browser }) => {
  await login(page, DEMO.dosen);
  await openClass(page, "absensi");
  await page.getByRole("button", { name: "Buka absensi pertemuan 16" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Durasi (menit)").fill("10");
  await dialog.getByRole("button", { name: /Buka & tampilkan QR/ }).click();

  await expect(page.getByRole("img", { name: /QR check-in, kode [A-Z2-9]{6}/ })).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
  const label = (await page.getByRole("img", { name: /QR check-in/ }).getAttribute("aria-label")) ?? "";
  const token = label.slice(-6);
  const counter = page.getByText("Sudah hadir").locator("xpath=following-sibling::p");
  await expect(counter).toHaveText(/^0\/\d+$/);

  // Mahasiswa membuka URL QR → counter dosen bertambah via Realtime (tanpa reload)
  const student = await browser.newContext();
  const sp = await student.newPage();
  await login(sp, DEMO.rina);
  await sp.goto(`/mahasiswa/absensi/check-in?token=${token}`);
  await expect.poll(async () => (await rinaRecordAt16())?.status, { timeout: 30_000 }).toBe("hadir");
  await student.close();
  await expect(counter).toHaveText(/^1\/\d+$/, { timeout: 20_000 });
  await page.getByRole("button", { name: "5 menit" }).click();
  await expect(page.getByText("Diperpanjang 5 menit")).toBeVisible();

  await page.getByRole("button", { name: "Tutup sesi" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Tutup sesi" }).click();
  await expect(page.getByRole("heading", { name: "Rekap kehadiran" })).toBeVisible();
  // Peserta lain yang belum check-in otomatis alpha
  await expect(page.getByText("Alpha").first()).toBeVisible();
  expect((await rinaRecordAt16())?.status).toBe("hadir");

  await page.getByRole("combobox", { name: /Ubah status Muhammad Nurrahman/ }).click();
  await page.getByRole("option", { name: "Izin" }).click();
  await expect.poll(async () => (await rinaRecordAt16())?.method).toBe("manual");
  expect((await rinaRecordAt16())?.status).toBe("izin");
});

test("bobot nilai: total harus 100%", async ({ page }) => {
  await login(page, DEMO.dosen);
  await openClass(page, "pengaturan");
  const save = page.getByRole("button", { name: "Simpan bobot" });
  const mid = page.getByLabel("UTS (%)");
  const original = await mid.inputValue();
  await mid.fill(String(Number(original) + 5));
  await expect(page.getByText(/harus 100%/)).toBeVisible();
  await expect(save).toBeDisabled();
  await mid.fill(original);
  await expect(save).toBeEnabled();
});

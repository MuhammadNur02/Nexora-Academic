import { expect, test } from "@playwright/test";

import { adminDb, BIMA_ID } from "./helpers/db";
import { pickOption } from "./helpers/select";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** Fitur v2 — legalisir transkrip, jadwal perwalian (+ kalender), pemantauan KRS admin. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 240_000 });

const PURPOSE = "E2E lamaran magang";
const LOCATION = "E2E Ruang Dosen B3";

async function cleanup() {
  const db = adminDb();
  await db.from("transcript_requests").delete().eq("student_id", BIMA_ID).eq("purpose", PURPOSE);
  await db.from("advising_sessions").delete().eq("location", LOCATION);
  await db
    .from("notifications")
    .delete()
    .eq("user_id", BIMA_ID)
    .in("type", ["legalization_status", "advising_session"]);
}

test.beforeAll(cleanup);
test.afterAll(cleanup);

test("mahasiswa mengajukan legalisir, BAAK memproses, status kembali ke mahasiswa", async ({ browser }) => {
  const student = await browser.newPage();
  await login(student, DEMO.bima, DEMO_PASSWORD, "/mahasiswa/khs/transkrip");
  await expect(student.getByRole("heading", { name: "Legalisir Transkrip" })).toBeVisible();
  await student.getByLabel("Jumlah lembar").fill("2");
  await student.getByLabel("Keperluan").fill(PURPOSE);
  await student.getByRole("button", { name: "Ajukan legalisir" }).click();
  await expect(student.getByText("Permohonan legalisir dikirim ke BAAK")).toBeVisible();
  await expect(student.getByText(`2 lembar · ${PURPOSE}`)).toBeVisible();

  const admin = await browser.newPage();
  await login(admin, DEMO.admin, DEMO_PASSWORD, "/admin/legalisir?status=diajukan");
  const row = admin.getByRole("row").filter({ hasText: PURPOSE });
  await row.getByRole("button", { name: "Proses" }).click();
  const dialog = admin.getByRole("dialog");
  await pickOption(dialog, "Status", /^Siap diambil/);
  await dialog.getByLabel(/Catatan untuk mahasiswa/).fill("Ambil di loket BAAK lantai 1");
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(admin.getByText("Status legalisir diperbarui")).toBeVisible();

  await student.reload();
  const item = student.getByRole("listitem").filter({ hasText: PURPOSE });
  await expect(item.getByText("Siap diambil")).toBeVisible();
  await expect(item.getByText("Catatan BAAK: Ambil di loket BAAK lantai 1")).toBeVisible();
  const { count } = await adminDb()
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", BIMA_ID)
    .eq("type", "legalization_status");
  expect(count).toBeGreaterThan(0);
});

test("dosen wali menjadwalkan perwalian, mahasiswa melihatnya di kalender", async ({ browser }) => {
  const lecturer = await browser.newPage();
  await login(lecturer, DEMO.dosen, DEMO_PASSWORD, "/dosen/perwalian");
  await lecturer.getByRole("button", { name: "Jadwalkan perwalian" }).click();
  const dialog = lecturer.getByRole("dialog");
  await pickOption(dialog, "Peserta", /Bima/);
  const date = await dialog.getByLabel("Tanggal").inputValue();
  await dialog.getByLabel("Lokasi / tautan rapat").fill(LOCATION);
  await dialog.getByRole("button", { name: "Simpan jadwal" }).click();
  await expect(lecturer.getByText("Jadwal perwalian dibuat")).toBeVisible();
  await expect(lecturer.getByText(LOCATION)).toBeVisible();

  const student = await browser.newPage();
  await login(student, DEMO.bima, DEMO_PASSWORD, `/kalender?bulan=${date.slice(0, 7)}`);
  const agenda = student.getByRole("region", { name: "Agenda bulan ini" });
  const item = agenda.getByRole("listitem").filter({ hasText: LOCATION });
  await expect(item.getByText("Perwalian dengan dosen PA")).toBeVisible();
});

test("admin memantau KRS periode aktif dan mencari mahasiswa", async ({ page }) => {
  await login(page, DEMO.admin, DEMO_PASSWORD, "/admin/krs");
  await expect(page.getByRole("heading", { name: "Pemantauan KRS" })).toBeVisible();
  await page.getByLabel("Cari mahasiswa").fill("Bima");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await expect(page).toHaveURL(/q=Bima/);
  await expect(page.getByRole("row").filter({ hasText: "Bima Satria Wibowo" })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Anisa Putri Maharani" })).toHaveCount(0);
});

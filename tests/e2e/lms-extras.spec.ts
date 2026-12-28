import { expect, test } from "@playwright/test";

import { adminDb, RINA_ID, rinaClassId } from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** Fase 7 — kuis online, forum diskusi kelas, kalender akademik. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 240_000 });

const QUIZ_TITLE = "Kuis 2: Standar e-learning";
const THREAD_TITLE = "E2E Diskusi Forum";
const EVENT_TITLE = "E2E Acara Kalender";

async function quizId() {
  const { data, error } = await adminDb().from("quizzes").select("id").eq("title", QUIZ_TITLE).single();
  if (error) throw error;
  return data.id;
}

async function cleanup() {
  const db = adminDb();
  await db
    .from("quiz_attempts")
    .delete()
    .eq("quiz_id", await quizId())
    .eq("student_id", RINA_ID);
  await db.from("forum_threads").delete().eq("title", THREAD_TITLE);
  await db.from("calendar_events").delete().eq("title", EVENT_TITLE);
}

test.beforeAll(cleanup);
test.afterAll(cleanup);

test("mahasiswa mengerjakan kuis sampai dikumpulkan dan melihat nilai", async ({ page }) => {
  await login(page, DEMO.rina, DEMO_PASSWORD, "/mahasiswa/kuis");
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/kuis");
  await page
    .getByRole("link", { name: new RegExp(QUIZ_TITLE) })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(QUIZ_TITLE);

  await page.getByRole("button", { name: "Mulai mengerjakan" }).click();
  await page.getByRole("button", { name: "Mulai", exact: true }).click();
  await expect(page.getByLabel("Navigasi soal")).toBeVisible({ timeout: 30_000 });

  // Jawab semua soal (urutan diacak): pilihan → klik opsi pertama, esai → isi teks. Autosave tiap jawaban.
  const main = page.getByRole("main");
  for (let i = 0; i < 5; i++) {
    const essay = main.getByRole("textbox");
    if (await essay.count()) {
      await essay
        .first()
        .fill("LMS memusatkan materi, tugas, dan penilaian sehingga pembelajaran lebih terukur.");
      await essay.first().blur();
    } else {
      await main.getByRole("radio").first().click();
    }
    await expect(page.getByText(/Tersimpan otomatis ·/)).toBeVisible({ timeout: 20_000 });
    if (i < 4) await page.getByRole("button", { name: "Berikutnya" }).click();
  }

  // Muat ulang: jawaban tetap tersimpan (pengerjaan dilanjutkan, bukan diulang)
  await expect(page.getByText("Menyimpan…")).toHaveCount(0, { timeout: 20_000 });
  await page.reload();
  await expect(page.getByRole("button", { name: /^Soal \d, terjawab/ })).toHaveCount(5, { timeout: 30_000 });

  await page.getByRole("button", { name: "Kumpulkan jawaban" }).click();
  await page.getByRole("button", { name: "Ya, kumpulkan" }).click();
  await expect(page.getByText("Jawaban sudah dikumpulkan")).toBeVisible({ timeout: 30_000 });
  // Ada esai → nilai disembunyikan sampai dosen menilai
  await expect(page.getByText("Menunggu penilaian esai oleh dosen.")).toBeVisible();
});

test("dosen melihat hasil kuis dan menilai esai", async ({ page }) => {
  const classId = await rinaClassId();
  const id = await quizId();
  await login(page, DEMO.dosen, DEMO_PASSWORD, `/dosen/kelas/${classId}/kuis/${id}/hasil`);
  await expect(page.getByRole("heading", { name: "Rekap mahasiswa" })).toBeVisible();
  const form = page.locator("form").filter({ hasText: "Muhammad Nurrahman" }).first();
  await form.getByLabel(/Nilai \(maks/).fill("5");
  await form.getByRole("button", { name: "Simpan nilai" }).click();
  await expect(page.getByText(/^Esai Muhammad .* dinilai$/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("cell", { name: /^\d+([,.]\d+)? \/ 14$/ })).toBeVisible({ timeout: 20_000 });
});

test("forum: mahasiswa membuka diskusi, dosen membalas & menandai jawaban", async ({ browser }) => {
  const classId = await rinaClassId();
  const student = await browser.newPage();
  await login(student, DEMO.rina, DEMO_PASSWORD, `/mahasiswa/perkuliahan/${classId}/forum`);
  await student.getByRole("button", { name: "Mulai diskusi" }).click();
  await student.getByLabel("Judul").fill(THREAD_TITLE);
  await student.locator("#thread-body").fill("Apakah materi pertemuan 5 masuk UTS?");
  await student.getByRole("button", { name: "Kirim diskusi" }).click();
  await expect(student.getByRole("heading", { name: THREAD_TITLE })).toBeVisible({ timeout: 30_000 });
  await student.close();

  const lecturer = await browser.newPage();
  await login(lecturer, DEMO.dosen, DEMO_PASSWORD, `/dosen/kelas/${classId}/forum`);
  await lecturer.getByRole("link", { name: new RegExp(THREAD_TITLE) }).click();
  await lecturer.locator("#reply-body").fill("Ya, pertemuan 1–7 masuk UTS.");
  await lecturer.getByRole("button", { name: "Kirim balasan" }).click();
  await expect(lecturer.getByText("Balasan terkirim")).toBeVisible({ timeout: 20_000 });
  await expect(
    lecturer.getByRole("listitem").filter({ hasText: "Ya, pertemuan 1–7 masuk UTS." }),
  ).toBeVisible();
  await expect(lecturer.locator("#reply-body")).toHaveValue("");
  await lecturer.getByRole("button", { name: "Tandai jawaban" }).click();
  await expect(lecturer.getByText("Jawaban dosen")).toBeVisible({ timeout: 20_000 });
  await lecturer.close();
});

test("kalender: admin menambah & menghapus acara, mahasiswa melihat agenda", async ({ browser }) => {
  const admin = await browser.newPage();
  await login(admin, DEMO.admin, DEMO_PASSWORD, "/kalender");
  await admin.locator("#ev-title").fill(EVENT_TITLE);
  await admin.getByRole("button", { name: "Simpan acara" }).click();
  await expect(admin.getByRole("region", { name: "Agenda bulan ini" }).getByText(EVENT_TITLE)).toBeVisible({
    timeout: 20_000,
  });
  await admin.close();

  const student = await browser.newPage();
  await login(student, DEMO.rina, DEMO_PASSWORD, "/kalender");
  await expect(student.getByRole("heading", { name: "Kalender akademik" })).toBeVisible();
  await expect(student.getByText(EVENT_TITLE).first()).toBeVisible();
  await expect(student.getByRole("button", { name: `Hapus acara ${EVENT_TITLE}` })).toHaveCount(0);
  await student.close();

  const admin2 = await browser.newPage();
  await login(admin2, DEMO.admin, DEMO_PASSWORD, "/kalender");
  await admin2.getByRole("button", { name: `Hapus acara ${EVENT_TITLE}` }).click();
  await admin2.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(admin2.getByText("Acara dihapus")).toBeVisible({ timeout: 20_000 });
});

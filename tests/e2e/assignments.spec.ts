import { expect, test } from "@playwright/test";

import {
  adminDb,
  cleanupE2eAssignment,
  E2E_ASSIGNMENT_TITLE,
  gradeE2eSubmission,
  RINA_ID,
  setupE2eAssignment,
} from "./helpers/db";

/** T4.5.7 — upload PDF valid, tolak .exe & file > batas, resubmit (file lama terhapus), terkunci setelah dinilai. */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(
  !PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });

let assignmentId = "";
test.beforeAll(async () => {
  assignmentId = await setupE2eAssignment();
});
test.afterAll(cleanupE2eAssignment);

const pdf = (name: string, bytes = 2048) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(bytes, 0x20), Buffer.from("\n%%EOF")]),
});

async function storedFiles() {
  const { data } = await adminDb().storage.from("submissions").list(`${assignmentId}/${RINA_ID}`);
  return (data ?? []).map((f) => f.name);
}

test("mahasiswa mengumpulkan, mengganti, lalu terkunci setelah dinilai", async ({ page }) => {
  await page.goto("/login?next=/mahasiswa/tugas");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/tugas");

  // Daftar + filter status
  await page.getByRole("radio", { name: /Belum dikumpulkan/ }).click();
  await page.getByRole("link", { name: new RegExp(E2E_ASSIGNMENT_TITLE) }).click();
  await expect(page).toHaveURL((u) => u.pathname === `/mahasiswa/tugas/${assignmentId}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(E2E_ASSIGNMENT_TITLE);

  // Markdown tersanitasi: teks tebal dirender, <script> tidak
  await expect(page.locator("article strong")).toHaveText("laporan");
  await expect(page.locator("article script")).toHaveCount(0);
  await expect(page.getByRole("timer")).toBeVisible();

  await page.waitForLoadState("networkidle");
  const input = page.locator('input[type="file"]');

  // Lapis client: .exe & ukuran
  await input.setInputFiles({
    name: "setup.exe",
    mimeType: "application/x-msdownload",
    buffer: Buffer.from("MZ"),
  });
  await expect(page.getByRole("alert").filter({ hasText: "Tipe file tidak diizinkan" })).toBeVisible();
  await input.setInputFiles(pdf("besar.pdf", 1024 * 1024 + 10));
  await expect(page.getByRole("alert").filter({ hasText: "melebihi batas 1 MB" })).toBeVisible();

  // Lapis server: MIME spoof (.exe diganti nama .pdf + Content-Type pdf) → magic bytes ditolak, objek dihapus
  await input.setInputFiles({
    name: "palsu.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat([Buffer.from("MZ"), Buffer.alloc(512, 0x90)]),
  });
  await page.getByRole("button", { name: "Kumpulkan tugas" }).click();
  await expect(page.getByText("Isi file tidak sesuai dengan formatnya").first()).toBeVisible();
  await expect.poll(storedFiles).toHaveLength(0);

  // Upload valid
  await input.setInputFiles(pdf("laporan.pdf"));
  await page.getByLabel("Catatan untuk dosen").fill("Versi pertama");
  await page.getByRole("button", { name: "Kumpulkan tugas" }).click();
  await expect(page.getByText("Tugas berhasil dikumpulkan")).toBeVisible();
  const panel = page.getByRole("region", { name: "Pengumpulan" });
  await expect(panel.getByText("laporan.pdf", { exact: true })).toBeVisible();
  await expect(panel.getByText("Terkumpul")).toBeVisible();
  expect(await storedFiles()).toHaveLength(1);

  // Resubmit → file lama dihapus dari Storage
  await panel.getByRole("button", { name: "Ganti berkas" }).click();
  await page.locator('input[type="file"]').setInputFiles(pdf("laporan-revisi.pdf", 4096));
  await page.getByRole("button", { name: "Kumpulkan ulang" }).click();
  await expect(panel.getByText("laporan-revisi.pdf", { exact: true })).toBeVisible();
  await expect(panel.getByText(/pengumpulan ke-2/)).toBeVisible();
  const files = await storedFiles();
  expect(files).toHaveLength(1);
  expect(files[0]).toMatch(/-laporan-revisi\.pdf$/);

  // Dinilai → skor & feedback tampil, tidak bisa diganti
  await gradeE2eSubmission(assignmentId, 88);
  await page.reload();
  await expect(panel.getByText("88", { exact: true })).toBeVisible();
  await expect(panel.getByText("Bagus, E2E.")).toBeVisible();
  await expect(panel.getByText("pengumpulan terkunci")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Ganti berkas" })).toHaveCount(0);
});

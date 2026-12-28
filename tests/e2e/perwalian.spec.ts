import { expect, test, type Page } from "@playwright/test";

import { activeKrsOf, BIMA_ID, resetBimaKrs } from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T5.6 + T4.2.8 — dosen wali menolak KRS → mahasiswa revisi & ajukan ulang → disetujui (massal) → perkuliahan. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 240_000 });
test.use({ actionTimeout: 30_000 });

test.beforeAll(resetBimaKrs);
test.afterAll(resetBimaKrs);

async function submitKrs(page: Page) {
  const summary = page.getByRole("complementary", { name: "Ringkasan KRS" });
  await summary.getByRole("button", { name: "Ajukan KRS" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Ajukan" }).click();
  await expect(summary.getByText("Menunggu persetujuan")).toBeVisible();
}

test("tolak → revisi → setujui", async ({ browser }) => {
  // 1. Bima mengisi & mengajukan KRS
  const student = await browser.newContext();
  const sp = await student.newPage();
  await login(sp, DEMO.bima, undefined, "/mahasiswa/krs");
  await sp.goto("/mahasiswa/krs");
  await sp.waitForLoadState("networkidle");
  await sp.getByRole("button", { name: "Mulai isi KRS" }).click();
  await sp.getByRole("button", { name: "Ambil Basis Data kelas A" }).click();
  await expect(sp.getByRole("button", { name: "Batalkan Basis Data kelas A" })).toBeVisible();
  await sp.getByRole("button", { name: "Ambil Pemrograman Web kelas A" }).click();
  await expect(sp.getByRole("button", { name: "Batalkan Pemrograman Web kelas A" })).toBeVisible();
  await submitKrs(sp);

  // 2. Dosen wali melihat di filter "Menunggu" lalu menolak dengan catatan
  const lecturer = await browser.newContext();
  const dp = await lecturer.newPage();
  await login(dp, DEMO.dosen);
  await dp.goto("/dosen/perwalian?status=submitted");
  await expect(dp.getByRole("link", { name: "Bima Satria Wibowo" })).toBeVisible();
  await dp.getByRole("link", { name: "Bima Satria Wibowo" }).click();
  await expect(dp.getByRole("heading", { level: 1, name: "Bima Satria Wibowo" })).toBeVisible();
  await expect(dp.getByRole("table", { name: "Mata kuliah dalam KRS" })).toContainText("Pemrograman Web");
  await dp.waitForLoadState("networkidle");

  await dp.getByRole("button", { name: "Tolak", exact: true }).click();
  const dialog = dp.getByRole("dialog");
  await dialog.getByLabel("Catatan revisi").fill("Kurang");
  await dialog.getByRole("button", { name: /Tolak & kirim/ }).click();
  await expect(dialog.getByText("Catatan penolakan minimal 10 karakter")).toBeVisible();
  const note = "Pemrograman Web diambil semester depan saja.";
  await dialog.getByLabel("Catatan revisi").fill(note);
  await dialog.getByRole("button", { name: /Tolak & kirim/ }).click();
  await expect(dialog).toBeHidden();
  await expect(dp.getByText("Perlu revisi").first()).toBeVisible();
  await expect(dp.getByText(`“${note}”`)).toBeVisible();
  expect((await activeKrsOf(BIMA_ID))?.status).toBe("rejected");

  // 3. Bima melihat catatan, merevisi, dan mengajukan ulang
  await sp.goto("/mahasiswa/krs");
  await sp.waitForLoadState("networkidle");
  await expect(sp.getByText(note).first()).toBeVisible();
  await sp.getByRole("button", { name: "Batalkan Pemrograman Web kelas A" }).click();
  await expect(sp.getByRole("button", { name: "Ambil Pemrograman Web kelas A" })).toBeVisible();
  await submitKrs(sp);

  // 4. Dosen menyetujui lewat persetujuan massal
  await dp.goto("/dosen/perwalian?status=submitted");
  await dp.waitForLoadState("networkidle");
  await dp.getByRole("checkbox", { name: "Pilih KRS Bima Satria Wibowo" }).click();
  // Hanya KRS Bima yang dipilih — jangan sampai menyetujui KRS seed mahasiswa lain
  await expect(dp.getByText("1 KRS dipilih")).toBeVisible();
  await dp.getByRole("button", { name: "Setujui terpilih" }).click();
  await expect(dp.getByText("1 KRS disetujui")).toBeVisible();
  await expect.poll(async () => (await activeKrsOf(BIMA_ID))?.status).toBe("approved");
  await lecturer.close();

  // 5. Kelas muncul di Perkuliahan Bima
  await sp.goto("/mahasiswa/perkuliahan");
  await expect(sp.getByText("Basis Data").first()).toBeVisible();
  await expect(sp.getByText("Pemrograman Web")).toHaveCount(0);
  await student.close();
});

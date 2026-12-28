import { expect, test } from "@playwright/test";

import {
  closeE2eSession,
  moveLecturerClassToToday,
  openE2eSession,
  rinaClassToday,
  rinaGpaFromDb,
} from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T4.1 — dashboard mahasiswa: IPK/IPS, progres SKS, KRS + CTA, jadwal + check-in, deadline, kehadiran, pengumuman. */
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & service role lokal",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

test("tile dashboard mahasiswa berisi data nyata & tautan aktif", async ({ page }) => {
  const db = await rinaGpaFromDb();
  const today = await rinaClassToday();
  if (today) await openE2eSession(today.classId);

  try {
    await login(page, DEMO.rina);
    await expect(page).toHaveURL(/\/mahasiswa$/);

    // IPK sama dengan view database
    await expect(page.getByText("IPK Kumulatif", { exact: true })).toBeVisible();
    await expect(
      page.getByText((db.ipk ?? 0).toFixed(2).replace(".", ","), { exact: true }).first(),
    ).toBeVisible();

    // Progres SKS: ring dengan nilai aria
    const ring = page.getByRole("progressbar", { name: /SKS kurikulum lulus/ });
    await expect(ring).toHaveAttribute(
      "aria-valuenow",
      String(Math.round(((db.creditsPassed ?? 0) / 144) * 100)),
    );

    // KRS + CTA
    await expect(page.getByText("KRS Semester Ini")).toBeVisible();
    await expect(page.getByRole("link", { name: "Lihat KRS" })).toHaveAttribute("href", "/mahasiswa/krs");

    // Deadline: hanya tugas yang belum dikumpulkan, tiap item menuju detail tugas
    const deadline = page
      .getByRole("heading", { name: "Tenggat Terdekat" })
      .locator("xpath=ancestor::*[self::div or self::section][2]");
    const firstTask = deadline
      .getByRole("link")
      .filter({ has: page.locator("time") })
      .first();
    await expect(firstTask).toHaveAttribute("href", /\/mahasiswa\/tugas\/[0-9a-f-]{36}$/);

    // Kehadiran
    await expect(page.getByRole("heading", { name: "Kehadiran" })).toBeVisible();
    await expect(page.getByText(/rata-rata \d+ mata kuliah/)).toBeVisible();

    // Pengumuman → markdown tidak mentah, tautan ke halaman pengumuman
    await expect(page.getByRole("link", { name: "Semua", exact: true })).toHaveAttribute(
      "href",
      "/pengumuman",
    );
    await expect(page.getByText(/\*\*/)).toHaveCount(0);

    // Jadwal hari ini + tombol check-in pada kelas yang sesinya dibuka
    if (today) {
      const checkIn = page.getByRole("link", { name: "Check-in sekarang" });
      await expect(checkIn).toBeVisible();
      await checkIn.click();
      await expect(page).toHaveURL(/\/mahasiswa\/absensi\/check-in$/);
    } else {
      await expect(page.getByText("Tidak ada kuliah hari ini")).toBeVisible();
    }
  } finally {
    if (today) await closeE2eSession(today.classId);
  }
});

test("dashboard dosen: jadwal hari ini + absensi, KRS, perlu dinilai, kehadiran", async ({ page }) => {
  const moved = await moveLecturerClassToToday();
  try {
    await login(page, DEMO.dosen);
    await expect(page).toHaveURL(/\/dosen$/);
    const todayTile = page
      .getByRole("heading", { name: "Mengajar Hari Ini" })
      .locator("xpath=ancestor::*[self::div or self::section][2]");
    const btn = todayTile.getByRole("link", { name: "Buka absensi E-Learning dan LMS" });
    await expect(btn).toHaveAttribute("href", `/dosen/kelas/${moved.classId}/absensi`);

    await openE2eSession(moved.classId);
    await page.reload();
    const qr = page.getByRole("link", { name: "Tampilkan QR E-Learning dan LMS" });
    await expect(qr).toHaveAttribute(
      "href",
      new RegExp(`/dosen/kelas/${moved.classId}/absensi/[0-9a-f-]{36}$`),
    );
    await qr.click();
    await expect(page.getByRole("img", { name: /QR check-in, kode E2EDSH/ })).toBeVisible();
    await page.goBack();

    // KRS menunggu → detail perwalian
    const krsTile = page
      .getByRole("heading", { name: "KRS Perlu Ditinjau" })
      .locator("xpath=ancestor::*[self::div or self::section][2]");
    const krs = krsTile.locator('a[href^="/dosen/perwalian/"]').first();
    await expect(krs).toHaveAttribute("href", /\/dosen\/perwalian\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("link", { name: /Tinjau semua/ })).toHaveAttribute(
      "href",
      "/dosen/perwalian?status=submitted",
    );

    // Perlu dinilai → halaman review tugas
    const toGrade = page.getByRole("link", { name: /belum/ }).first();
    await expect(toGrade).toHaveAttribute("href", /\/dosen\/kelas\/[0-9a-f-]{36}\/tugas\/[0-9a-f-]{36}$/);

    // Chart kehadiran: tabel aksesibel berisi persentase
    await expect(page.getByRole("table", { name: "Rata-rata kehadiran per kelas" })).toBeAttached();
    await expect(
      page.getByRole("table", { name: "Rata-rata kehadiran per kelas" }).getByRole("row"),
    ).toHaveCount(5);
  } finally {
    await closeE2eSession(moved.classId);
    await moved.restore();
  }
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/** T6.1.4 — axe: 0 pelanggaran serius/kritis di halaman utama tiap peran (light & dark). */
test.describe.configure({ timeout: 240_000 });

const PAGES = {
  publik: ["/", "/login", "/lupa-password"],
  mahasiswa: [
    "/mahasiswa",
    "/mahasiswa/krs",
    "/mahasiswa/khs",
    "/mahasiswa/perkuliahan",
    "/mahasiswa/tugas",
    "/mahasiswa/absensi",
    "/mahasiswa/kuis",
    "/kalender",
    "/pengumuman",
    "/notifikasi",
    "/profil",
  ],
  dosen: ["/dosen", "/dosen/kelas", "/dosen/perwalian", "/kalender"],
  admin: [
    "/admin/periode",
    "/admin/prodi",
    "/admin/mata-kuliah",
    "/admin/kelas",
    "/admin/pengguna",
    "/admin/pengumuman",
    "/kalender",
  ],
} as const;

async function audit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600); // animasi masuk (BlurText, AnimatedList) selesai
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map(
      (v) =>
        `${path} · ${v.id} (${v.impact}): ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    );
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`tema ${theme}`, () => {
    test.use({ colorScheme: theme });

    test(`publik (${theme})`, async ({ page }) => {
      const found: string[] = [];
      for (const p of PAGES.publik) found.push(...(await audit(page, p)));
      expect(found).toEqual([]);
    });

    for (const role of ["mahasiswa", "dosen", "admin"] as const) {
      test(`${role} (${theme})`, async ({ page }) => {
        test.skip(!DEMO_PASSWORD, "butuh DEMO_PASSWORD");
        await login(page, DEMO[role === "mahasiswa" ? "rina" : role]);
        const found: string[] = [];
        for (const p of PAGES[role]) found.push(...(await audit(page, p)));
        expect(found).toEqual([]);
      });
    }
  });
}

import { expect, test, type Page } from "@playwright/test";

/**
 * T2.6.9 — butuh Supabase lokal + seed (`pnpm db:reset`) dan DEMO_PASSWORD di env.
 * Dilewati otomatis bila DEMO_PASSWORD tidak tersedia (mis. CI tanpa DB).
 */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(!PASSWORD, "DEMO_PASSWORD tidak diset — lewati E2E auth");
// Supabase lokal bisa lambat (banyak stack Docker) → beri ruang waktu, jalankan berurutan
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.use({ actionTimeout: 30_000 });

const accounts = {
  mahasiswa: { email: "mahasiswa.demo@nexora.ac.id", home: "/mahasiswa", heading: /Julian/ },
  dosen: { email: "dosen.demo@nexora.ac.id", home: "/dosen", heading: /Arif/ },
  admin: { email: "admin.demo@nexora.ac.id", home: "/admin", heading: /Ringkasan Akademik/ },
} as const;

async function login(page: Page, email: string, password = PASSWORD ?? "") {
  await page.goto("/login");
  // Tunggu hydrate: klik sebelum JS siap = submit native (bukan Server Action)
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test.describe("autentikasi & RBAC", () => {
  for (const [role, acc] of Object.entries(accounts)) {
    test(`login ${role} → dashboard sendiri`, async ({ page }) => {
      await login(page, acc.email);
      await expect(page).toHaveURL(new RegExp(`${acc.home}$`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(acc.heading);
    });
  }

  test("password salah → pesan generik", async ({ page }) => {
    await login(page, accounts.mahasiswa.email, "salah-sekali-123");
    await expect(page.locator("form").getByRole("alert")).toContainText("Email atau password salah");
    await expect(page).toHaveURL(/\/login/);
  });

  test("tanpa sesi → diarahkan ke login dengan next", async ({ page }) => {
    await page.goto("/dosen");
    await expect(page).toHaveURL(/\/login\?next=%2Fdosen/);
  });

  test("mahasiswa membuka /dosen dan /admin → ditolak ke dashboard sendiri", async ({ page }) => {
    await login(page, accounts.mahasiswa.email);
    await expect(page).toHaveURL(/\/mahasiswa$/);
    await page.goto("/dosen");
    await expect(page).toHaveURL(/\/mahasiswa\?akses=ditolak/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/mahasiswa\?akses=ditolak/);
  });

  test("role switcher berganti sesi asli mahasiswa ↔ dosen", async ({ page }) => {
    await login(page, accounts.mahasiswa.email);
    await expect(page).toHaveURL(/\/mahasiswa$/);

    await page.getByRole("radio", { name: "Dosen" }).click();
    await expect(page).toHaveURL(/\/dosen$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(accounts.dosen.heading);
    // Sesi benar-benar berganti: halaman mahasiswa kini ditolak oleh guard server
    await page.goto("/mahasiswa");
    await expect(page).toHaveURL(/\/dosen\?akses=ditolak/);

    await page.getByRole("radio", { name: "Mahasiswa" }).click();
    await expect(page).toHaveURL(/\/mahasiswa$/);
  });

  test("logout menghapus sesi", async ({ page }) => {
    await login(page, accounts.dosen.email);
    await expect(page).toHaveURL(/\/dosen$/);
    await page.getByRole("button", { name: /Menu akun/ }).click();
    await page.getByRole("menuitem", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/dosen");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});

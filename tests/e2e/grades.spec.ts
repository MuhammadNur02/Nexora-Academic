import { expect, test } from "@playwright/test";

import { rinaGpaFromDb } from "./helpers/db";

/** T4.3 — KHS (Menunggu, semester, sorting, rincian), tren IPS/IPK, transkrip + PDF. */
const PASSWORD = process.env.DEMO_PASSWORD;
test.skip(
  !PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY,
  "butuh DEMO_PASSWORD & SUPABASE_SERVICE_ROLE_KEY",
);
test.describe.configure({ mode: "serial", timeout: 180_000 });

const id = (n: number | null) => (n == null ? "–" : n.toFixed(2).replace(".", ","));

test("KHS, tren, transkrip & PDF", async ({ page }) => {
  const db = await rinaGpaFromDb();

  await page.goto("/login?next=/mahasiswa/khs");
  await page.waitForLoadState("networkidle");
  await page.locator("form[data-hydrated]").waitFor({ timeout: 60_000 });
  await page.getByLabel("Email kampus").fill("mahasiswa.demo@nexora.ac.id");
  await page.getByLabel("Kata sandi", { exact: true }).fill(PASSWORD ?? "");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/khs");

  // Semester berjalan: belum final → "Menunggu", IPS kosong
  const khs = page.getByRole("region", { name: "Kartu Hasil Studi" });
  await expect(khs.getByRole("combobox", { name: "Pilih semester" })).toContainText("berjalan");
  await expect(khs.getByText("Menunggu").first()).toBeVisible();
  await expect(khs.getByText(/belum difinalisasi dosen/)).toBeVisible();

  // Tren: tabel alternatif = jumlah semester final; IPK terakhir = view DB
  await page.getByText("Lihat sebagai tabel").click();
  const trendRows = page.getByRole("region", { name: "Tren IPS & IPK" }).locator("tbody tr");
  await expect(trendRows).toHaveCount(db.semesters.length);
  await expect(trendRows.last().locator("td").nth(2)).toHaveText(id(db.ipk));
  await expect(trendRows.last().locator("td").nth(1)).toHaveText(id(db.semesters.at(-1)?.ips ?? null));

  // Semester lalu: nilai resmi tampil
  await khs.getByRole("combobox", { name: "Pilih semester" }).click();
  await page.getByRole("option").nth(1).click();
  await expect(khs.getByText("Menunggu")).toHaveCount(0);

  // Sorting: kolom Nilai Akhir
  const th = khs.getByRole("columnheader", { name: /Nilai Akhir/ });
  await th.getByRole("button").click();
  await expect(th).toHaveAttribute("aria-sort", /ascending|descending/);
  const first = await th.getAttribute("aria-sort");
  await th.getByRole("button").click();
  await expect(th).not.toHaveAttribute("aria-sort", first ?? "");

  // Baris expandable: rincian tugas & bobot komponen
  const expand = khs.getByRole("button", { name: /^Rincian nilai / }).first();
  await expand.click();
  await expect(expand).toHaveAttribute("aria-expanded", "true");
  await expect(khs.getByText("Rincian nilai tugas")).toBeVisible();
  await expect(khs.getByText(/Bobot komponen: Tugas/)).toBeVisible();

  // Transkrip
  await page.getByRole("link", { name: "Transkrip" }).click();
  await expect(page).toHaveURL((u) => u.pathname === "/mahasiswa/khs/transkrip");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Transkrip Akademik");
  await expect(page.locator("dt", { hasText: /^IPK$/ }).locator("+ dd")).toHaveText(id(db.ipk));

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Unduh PDF" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^Transkrip-.+\.pdf$/);
  const res = await page.request.get("/api/transkrip");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/pdf");
  expect((await res.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("PDF transkrip butuh login", async ({ request }) => {
  const res = await request.get("/api/transkrip");
  expect(res.status()).toBe(401);
});

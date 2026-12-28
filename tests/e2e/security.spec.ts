import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import type { Database } from "../../src/types/database.types";

import { adminDb, BIMA_ID, RINA_ID, rinaClassId } from "./helpers/db";
import { DEMO, DEMO_PASSWORD, login } from "./helpers/session";

/**
 * T6.2.2 — uji akses silang: mahasiswa A ↔ B, dosen kelas lain, URL tebakan UUID,
 * signed URL kedaluwarsa. Memakai sesi pengguna asli (anon key + login), bukan service role.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
test.skip(
  !DEMO_PASSWORD || !process.env.SUPABASE_SERVICE_ROLE_KEY || !url || !anon,
  "butuh env Supabase lokal",
);
test.describe.configure({ mode: "serial", timeout: 120_000 });

async function as(email: string) {
  const c = createClient<Database>(url, anon, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: DEMO_PASSWORD ?? "" });
  if (error) throw error;
  return c;
}

test("mahasiswa tidak bisa membaca/mengubah data mahasiswa lain", async () => {
  const rina = await as(DEMO.rina);

  const { data: krs } = await rina.from("krs").select("id").eq("student_id", BIMA_ID);
  expect(krs).toEqual([]);
  const { data: grades } = await rina
    .from("grades")
    .select("id, enrollments!inner(student_id)")
    .eq("enrollments.student_id", BIMA_ID);
  expect(grades).toEqual([]);
  const { data: subs } = await rina.from("submissions").select("id, student_id");
  expect((subs ?? []).every((s) => s.student_id === RINA_ID)).toBe(true);
  const { data: att } = await rina.from("attendance_records").select("student_id");
  expect((att ?? []).every((a) => a.student_id === RINA_ID)).toBe(true);

  // Ubah profil orang lain / naikkan peran sendiri → tidak ada baris terdampak / ditolak
  const { data: other } = await rina
    .from("profiles")
    .update({ full_name: "Diretas" })
    .eq("id", BIMA_ID)
    .select("id");
  expect(other ?? []).toEqual([]);
  const { error: roleErr, data: selfRole } = await rina
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", RINA_ID)
    .select("role");
  expect(roleErr !== null || selfRole?.[0]?.role !== "admin").toBe(true);
  const { data: me } = await adminDb().from("profiles").select("role, full_name").eq("id", BIMA_ID).single();
  expect(me?.full_name).not.toBe("Diretas");

  // Storage: folder submission orang lain tidak terbaca
  const { data: bimaSub } = await adminDb()
    .from("submissions")
    .select("storage_path")
    .eq("student_id", BIMA_ID)
    .limit(1);
  const path = bimaSub?.[0]?.storage_path;
  if (path) {
    const { data: dl } = await rina.storage.from("submissions").download(path);
    expect(dl).toBeNull();
    const { data: signed } = await rina.storage.from("submissions").createSignedUrl(path, 60);
    expect(signed).toBeNull();
  }

  // Nilai sendiri tidak bisa diubah oleh mahasiswa
  const { data: enr } = await adminDb().from("enrollments").select("id").eq("student_id", RINA_ID);
  const rinaEnrollments = (enr ?? []).map((e) => e.id);
  expect(rinaEnrollments.length).toBeGreaterThan(0);
  const { data: graded } = await rina
    .from("grades")
    .update({ final_score: 100 })
    .in("enrollment_id", rinaEnrollments)
    .select("id");
  expect(graded ?? []).toEqual([]);
});

test("dosen tidak bisa mengakses kelas yang tidak diampu", async ({ page }) => {
  const db = adminDb();
  const { data: foreign } = await db
    .from("course_classes")
    .select("id, academic_periods!inner(is_active)")
    .neq("lecturer_id", "00000000-0000-4000-8000-0000000000d1")
    .eq("academic_periods.is_active", true)
    .limit(1)
    .single();
  expect(foreign).toBeTruthy();
  const classId = foreign?.id ?? "";

  const dosen = await as(DEMO.dosen);
  // Policy advisor_read sengaja: dosen wali boleh melihat nilai mahasiswa perwaliannya di kelas mana pun.
  const { data: g } = await dosen
    .from("grades")
    .select("id, enrollments!inner(class_id, student_id)")
    .eq("enrollments.class_id", classId);
  const { data: advisees } = await db
    .from("profiles")
    .select("id")
    .eq("advisor_id", "00000000-0000-4000-8000-0000000000d1");
  const mine = new Set((advisees ?? []).map((a) => a.id));
  const { count: total } = await db
    .from("grades")
    .select("id, enrollments!inner(class_id)", { count: "exact", head: true })
    .eq("enrollments.class_id", classId);
  expect((g ?? []).every((r) => mine.has(r.enrollments.student_id))).toBe(true);
  expect(g?.length ?? 0).toBeLessThan(total ?? 0);
  const { error: insErr } = await dosen.from("announcements").insert({
    class_id: classId,
    author_id: "00000000-0000-4000-8000-0000000000d1",
    audience: "all",
    title: "x",
    body: "x",
  });
  expect(insErr).not.toBeNull();
  const { error: sesErr } = await dosen.rpc("open_attendance_session", {
    p_class_id: classId,
    p_meeting: 16,
    p_minutes: 5,
  });
  expect(sesErr).not.toBeNull();

  await login(page, DEMO.dosen);
  // PPR men-stream shell lebih dulu → notFound() di dalam stream menjadi "soft 404" (status 200, UI 404, noindex)
  await page.goto(`/dosen/kelas/${classId}`);
  await expect(page.getByText("Halaman tidak ditemukan")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
});

test("URL tebakan & peran salah tidak membuka apa pun", async ({ page }) => {
  await login(page, DEMO.rina);
  const guess = "11111111-1111-4111-8111-111111111111";
  for (const path of [
    `/mahasiswa/tugas/${guess}`,
    `/mahasiswa/perkuliahan/${guess}`,
    "/mahasiswa/tugas/bukan-uuid",
  ]) {
    await page.goto(path);
    await expect(page.getByText("Halaman tidak ditemukan")).toBeVisible();
  }
  expect((await page.goto(`/api/krs/${guess}/pdf`))?.status()).toBe(404);

  await page.goto("/admin/pengguna");
  await expect(page).toHaveURL(/\/mahasiswa\?akses=ditolak$/);
  await page.goto("/dosen");
  await expect(page).toHaveURL(/\/mahasiswa\?akses=ditolak$/);
});

test("signed URL: berlaku untuk peserta, ditolak setelah kedaluwarsa", async () => {
  const db = adminDb();
  const path = `${await rinaClassId()}/16/e2e-signed-url.pdf`;
  const { error: upErr } = await db.storage
    .from("materials")
    .upload(path, Buffer.from("%PDF-1.4\n%%EOF"), { contentType: "application/pdf", upsert: true });
  expect(upErr).toBeNull();
  try {
    const rina = await as(DEMO.rina);
    const { data, error } = await rina.storage.from("materials").createSignedUrl(path, 2);
    expect(error).toBeNull();
    expect((await fetch(data?.signedUrl ?? "")).ok).toBe(true);
    await new Promise((r) => setTimeout(r, 3500));
    expect((await fetch(data?.signedUrl ?? "")).ok).toBe(false);

    // Mahasiswa yang tidak terdaftar di kelas tidak bisa membuat signed URL
    const bima = await as(DEMO.bima);
    const { data: enrolled } = await db
      .from("enrollments")
      .select("id")
      .eq("student_id", BIMA_ID)
      .eq("class_id", await rinaClassId());
    if (!enrolled?.length) {
      const { data: denied } = await bima.storage.from("materials").createSignedUrl(path, 60);
      expect(denied).toBeNull();
    }
  } finally {
    await db.storage.from("materials").remove([path]);
  }
});

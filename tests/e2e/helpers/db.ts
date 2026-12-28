import { createClient } from "@supabase/supabase-js";

import type { Database } from "../../../src/types/database.types";

/**
 * Helper E2E: reset data uji via service role. HANYA untuk Supabase lokal (127.0.0.1/localhost) —
 * menolak berjalan terhadap URL lain agar tidak pernah menyentuh database produksi.
 */
export function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:57321";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY wajib untuk E2E yang mengubah data");
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
    throw new Error(`E2E reset hanya untuk Supabase lokal, bukan ${url}`);
  }
  return createClient<Database>(url, key, { auth: { persistSession: false } });
}

export const BIMA_ID = "00000000-0000-4000-8000-000000002501";

/** Hapus KRS periode aktif milik Bima (beserta krs_items, enrollments, grades terkait). */
export async function resetBimaKrs() {
  const db = adminDb();
  const { data: period } = await db.from("academic_periods").select("id").eq("is_active", true).single();
  if (!period) throw new Error("Tidak ada periode aktif");
  const { data: krs } = await db
    .from("krs")
    .select("id")
    .eq("student_id", BIMA_ID)
    .eq("period_id", period.id);
  for (const k of krs ?? []) {
    await db.from("enrollments").delete().eq("krs_id", k.id);
    await db.from("krs").delete().eq("id", k.id);
  }
}

export const RINA_ID = "00000000-0000-4000-8000-000000002401";
const D1_ID = "00000000-0000-4000-8000-0000000000d1";
export const E2E_TOKENS = { open: "E2EABC", expired: "E2EXPD" } as const;

/** Kelas aktif Rina (PIF505 A) — sesi uji di pertemuan 15 (terbuka) & 16 (kedaluwarsa). */
export async function rinaClassId() {
  const db = adminDb();
  const { data, error } = await db
    .from("course_classes")
    .select("id, courses!inner(code), academic_periods!inner(is_active)")
    .eq("courses.code", "PIF505")
    .eq("class_name", "A")
    .eq("academic_periods.is_active", true)
    .single();
  if (error) throw error;
  return data.id;
}

export async function cleanupAttendanceSessions() {
  const db = adminDb();
  const classId = await rinaClassId();
  await db.from("attendance_sessions").delete().eq("class_id", classId).in("meeting_number", [15, 16]);
  await db.from("attendance_attempts").delete().eq("user_id", RINA_ID);
}

export async function setupAttendanceSessions() {
  await cleanupAttendanceSessions();
  const db = adminDb();
  const classId = await rinaClassId();
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const { error } = await db.from("attendance_sessions").insert([
    {
      class_id: classId,
      meeting_number: 15,
      token: E2E_TOKENS.open,
      opened_by: D1_ID,
      opened_at: iso(now - 60_000),
      expires_at: iso(now + 15 * 60_000),
      topic: "E2E sesi terbuka",
    },
    {
      class_id: classId,
      meeting_number: 16,
      token: E2E_TOKENS.expired,
      opened_by: D1_ID,
      opened_at: iso(now - 30 * 60_000),
      expires_at: iso(now - 20 * 60_000),
      topic: "E2E sesi kedaluwarsa",
    },
  ]);
  if (error) throw error;
}

export const E2E_ASSIGNMENT_TITLE = "E2E Tugas Unggah";

/** Hapus tugas uji beserta submission, berkas Storage, notifikasi; hitung ulang nilai tugas Rina. */
export async function cleanupE2eAssignment() {
  const db = adminDb();
  const classId = await rinaClassId();
  const { data: rows } = await db.from("assignments").select("id").eq("title", E2E_ASSIGNMENT_TITLE);
  for (const { id } of rows ?? []) {
    const { data: files } = await db.storage.from("submissions").list(`${id}/${RINA_ID}`);
    if (files?.length) {
      await db.storage.from("submissions").remove(files.map((f) => `${id}/${RINA_ID}/${f.name}`));
    }
    await db.from("submissions").delete().eq("assignment_id", id);
    await db.from("notifications").delete().eq("link", `/mahasiswa/tugas/${id}`);
    await db.from("assignments").delete().eq("id", id);
  }
  await db.rpc("recompute_assignment_score", { p_class_id: classId, p_student_id: RINA_ID });
}

/** Tugas uji di kelas Rina: PDF/DOCX, maks. 1 MB, tenggat 2 hari lagi. */
export async function setupE2eAssignment(): Promise<string> {
  await cleanupE2eAssignment();
  const db = adminDb();
  const classId = await rinaClassId();
  const { data, error } = await db
    .from("assignments")
    .insert({
      class_id: classId,
      title: E2E_ASSIGNMENT_TITLE,
      instructions: "## Instruksi\nUnggah **laporan** dalam PDF.\n\n<script>alert(1)</script>",
      due_at: new Date(Date.now() + 2 * 86_400_000).toISOString(),
      allowed_extensions: ["pdf", "docx"],
      max_file_mb: 1,
      allow_late: true,
      created_by: D1_ID,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Menilai submission Rina (seolah dosen) — untuk menguji penguncian. */
export async function gradeE2eSubmission(assignmentId: string, score: number) {
  const db = adminDb();
  const { error } = await db
    .from("submissions")
    .update({
      score,
      status: "graded",
      feedback: "Bagus, E2E.",
      graded_by: D1_ID,
      graded_at: new Date().toISOString(),
    })
    .eq("assignment_id", assignmentId)
    .eq("student_id", RINA_ID);
  if (error) throw error;
}

export const E2E_MATERIAL_TITLE = "E2E Modul PDF";
const E2E_MATERIAL_MEETING = 14;

/** Hapus materi PDF uji (row + objek Storage). */
export async function cleanupE2eMaterial() {
  const db = adminDb();
  const { data } = await db.from("materials").select("id, storage_path").eq("title", E2E_MATERIAL_TITLE);
  const paths = (data ?? []).flatMap((m) => (m.storage_path ? [m.storage_path] : []));
  if (paths.length) await db.storage.from("materials").remove(paths);
  await db.from("materials").delete().eq("title", E2E_MATERIAL_TITLE);
}

/** Unggah PDF kecil ke bucket `materials` untuk kelas Rina (PIF505 A) pertemuan 14. */
export async function setupE2eMaterial() {
  await cleanupE2eMaterial();
  const db = adminDb();
  const classId = await rinaClassId();
  const path = `${classId}/${E2E_MATERIAL_MEETING}/e2e-modul.pdf`;
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
  );
  const up = await db.storage
    .from("materials")
    .upload(path, pdf, { contentType: "application/pdf", upsert: true });
  if (up.error) throw up.error;
  const { error } = await db.from("materials").insert({
    class_id: classId,
    meeting_number: E2E_MATERIAL_MEETING,
    title: E2E_MATERIAL_TITLE,
    type: "pdf",
    storage_path: path,
    file_name: "e2e-modul.pdf",
    file_size: pdf.length,
    mime_type: "application/pdf",
    uploaded_by: D1_ID,
  });
  if (error) throw error;
  return { classId, meeting: E2E_MATERIAL_MEETING };
}

/** Kelas periode aktif dari mata kuliah yang TIDAK sedang diambil Rina semester ini — untuk uji akses. */
export async function classNotEnrolledByRina() {
  const db = adminDb();
  const { data: mine, error: e1 } = await db
    .from("enrollments")
    .select("course_classes!inner(course_id, academic_periods!inner(is_active))")
    .eq("student_id", RINA_ID)
    .eq("course_classes.academic_periods.is_active", true);
  if (e1) throw e1;
  const myCourses = new Set((mine ?? []).map((e) => e.course_classes.course_id));
  const { data, error } = await db
    .from("course_classes")
    .select("id, course_id, courses(name), academic_periods!inner(is_active)")
    .eq("academic_periods.is_active", true);
  if (error) throw error;
  const other = (data ?? []).find((c) => !myCourses.has(c.course_id));
  if (!other) throw new Error("Tidak ada kelas lain untuk uji akses");
  return { id: other.id, courseName: other.courses?.name ?? "" };
}

/** IPK & jumlah semester final Rina langsung dari view DB — acuan untuk UI. */
export async function rinaGpaFromDb() {
  const db = adminDb();
  const [cum, sem] = await Promise.all([
    db.from("v_student_cumulative_gpa").select("ipk, credits_passed").eq("student_id", RINA_ID).single(),
    db
      .from("v_student_semester_gpa")
      .select("period_code, ips")
      .eq("student_id", RINA_ID)
      .order("period_code"),
  ]);
  if (cum.error) throw cum.error;
  if (sem.error) throw sem.error;
  return { ipk: cum.data.ipk, creditsPassed: cum.data.credits_passed, semesters: sem.data };
}

export const PIF_PROGRAM_ID = "a0000000-0000-4000-8000-000000000001";

/**
 * Akun sementara untuk uji yang mengubah kredensial/notifikasi — akun demo tidak disentuh.
 * Profil dibuat otomatis oleh trigger handle_new_user dari user_metadata.
 */
export async function createTempUser(role: "mahasiswa" | "dosen", password: string) {
  const db = adminDb();
  const email = `e2e-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@nexora.ac.id`;
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role, full_name: `Uji E2E ${role}`, study_program_id: PIF_PROGRAM_ID },
  });
  if (error) throw error;
  return { id: data.user.id, email };
}

/** Hapus akun sementara (profil & notifikasi ikut terhapus via ON DELETE CASCADE) + objek avatar. */
export async function deleteTempUser(id: string) {
  const db = adminDb();
  const { data: files } = await db.storage.from("avatars").list(id);
  if (files?.length) await db.storage.from("avatars").remove(files.map((f) => `${id}/${f.name}`));
  await db.auth.admin.deleteUser(id);
}

export async function insertNotification(userId: string, title: string, link: string | null = null) {
  const db = adminDb();
  const { error } = await db.from("notifications").insert({ user_id: userId, type: "e2e", title, link });
  if (error) throw error;
}

export async function profileOf(id: string) {
  const db = adminDb();
  const { data, error } = await db
    .from("profiles")
    .select("phone, avatar_url, nickname")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

const WIB_DAYS = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] as const;

/** Kelas aktif Rina yang jadwalnya HARI INI (WIB), atau null (mis. Minggu). */
export async function rinaClassToday() {
  const db = adminDb();
  const dayIdx = new Date(Date.now() + 7 * 3_600_000).getUTCDay();
  const day = WIB_DAYS[dayIdx];
  if (!day || day === "minggu") return null;
  const { data, error } = await db
    .from("enrollments")
    .select("class_id, course_classes!inner(id, day, courses(name), academic_periods!inner(is_active))")
    .eq("student_id", RINA_ID)
    .eq("status", "active")
    .eq("course_classes.day", day)
    .eq("course_classes.academic_periods.is_active", true)
    .limit(1);
  if (error) throw error;
  const row = data[0];
  return row ? { classId: row.class_id, courseName: row.course_classes.courses?.name ?? "" } : null;
}

export const E2E_DASH_TOKEN = "E2EDSH";

/** Sesi absensi terbuka (pertemuan 14) pada kelas tertentu — untuk tombol check-in dashboard. */
export async function openE2eSession(classId: string) {
  const db = adminDb();
  await closeE2eSession(classId);
  const now = Date.now();
  const { error } = await db.from("attendance_sessions").insert({
    class_id: classId,
    meeting_number: 14,
    token: E2E_DASH_TOKEN,
    opened_by: D1_ID,
    opened_at: new Date(now - 60_000).toISOString(),
    expires_at: new Date(now + 15 * 60_000).toISOString(),
    topic: "E2E dashboard",
  });
  if (error) throw error;
}

export async function closeE2eSession(classId: string) {
  const db = adminDb();
  await db.from("attendance_sessions").delete().eq("class_id", classId).eq("meeting_number", 14);
}

/** KRS periode aktif milik seorang mahasiswa (id + status). */
export async function activeKrsOf(studentId: string) {
  const db = adminDb();
  const { data, error } = await db
    .from("krs")
    .select("id, status, academic_periods!inner(is_active)")
    .eq("student_id", studentId)
    .eq("academic_periods.is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data ? { id: data.id, status: data.status } : null;
}

// ---------------------------------------------------------------- Fase 5: alat dosen

export const E2E_LECTURER_PREFIX = "E2E Dosen";

/** Hapus semua artefak uji dosen (materi tautan, pengumuman, tugas) di kelas Rina. */
export async function cleanupLecturerArtifacts() {
  const db = adminDb();
  const classId = await rinaClassId();
  const { data: mats } = await db
    .from("materials")
    .select("id, storage_path")
    .eq("class_id", classId)
    .like("title", `${E2E_LECTURER_PREFIX}%`);
  const paths = (mats ?? []).flatMap((m) => (m.storage_path ? [m.storage_path] : []));
  if (paths.length) await db.storage.from("materials").remove(paths);
  await db.from("materials").delete().eq("class_id", classId).like("title", `${E2E_LECTURER_PREFIX}%`);
  const { data: anns } = await db
    .from("announcements")
    .select("id, title")
    .eq("class_id", classId)
    .like("title", `${E2E_LECTURER_PREFIX}%`);
  for (const a of anns ?? []) {
    await db.from("notifications").delete().like("title", `%${a.title}%`);
    await db.from("announcements").delete().eq("id", a.id);
  }
  const { data: asg } = await db
    .from("assignments")
    .select("id")
    .eq("class_id", classId)
    .like("title", `${E2E_LECTURER_PREFIX}%`);
  for (const { id } of asg ?? []) {
    const { data: subs } = await db.from("submissions").select("storage_path").eq("assignment_id", id);
    if (subs?.length) await db.storage.from("submissions").remove(subs.map((s) => s.storage_path));
    await db.from("submissions").delete().eq("assignment_id", id);
    await db.from("notifications").delete().eq("link", `/mahasiswa/tugas/${id}`);
    await db.from("assignments").delete().eq("id", id);
    await db.rpc("recompute_assignment_score", { p_class_id: classId, p_student_id: RINA_ID });
  }
}

/** Submission Rina (PDF kecil di Storage) pada tugas uji, seolah sudah mengumpulkan. */
export async function insertRinaSubmission(assignmentId: string) {
  const db = adminDb();
  const path = `${assignmentId}/${RINA_ID}/${crypto.randomUUID()}-laporan.pdf`;
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
  );
  const up = await db.storage.from("submissions").upload(path, pdf, { contentType: "application/pdf" });
  if (up.error) throw up.error;
  const { error } = await db.from("submissions").insert({
    assignment_id: assignmentId,
    student_id: RINA_ID,
    storage_path: path,
    file_name: "laporan.pdf",
    file_size: pdf.length,
    mime_type: "application/pdf",
  });
  if (error) throw error;
}

export async function submissionScore(assignmentId: string) {
  const db = adminDb();
  const { data } = await db
    .from("submissions")
    .select("score, status")
    .eq("assignment_id", assignmentId)
    .eq("student_id", RINA_ID)
    .single();
  return data;
}

/** Nilai UTS Rina di kelas uji. */
export async function rinaGradeRow() {
  const db = adminDb();
  const classId = await rinaClassId();
  const { data, error } = await db
    .from("grades")
    .select("id, mid_score, enrollments!inner(class_id, student_id)")
    .eq("enrollments.class_id", classId)
    .eq("enrollments.student_id", RINA_ID)
    .single();
  if (error) throw error;
  return { id: data.id, mid: data.mid_score === null ? null : Number(data.mid_score) };
}

export async function setRinaMid(value: number | null) {
  const db = adminDb();
  const { id } = await rinaGradeRow();
  const { error } = await db.from("grades").update({ mid_score: value }).eq("id", id);
  if (error) throw error;
}

/** Hapus sesi pertemuan 16 lalu hitung ulang nilai kehadiran seluruh peserta. */
export async function cleanupLecturerSession() {
  const db = adminDb();
  const classId = await rinaClassId();
  await db.from("attendance_sessions").delete().eq("class_id", classId).eq("meeting_number", 16);
  const { data: enr } = await db
    .from("enrollments")
    .select("student_id")
    .eq("class_id", classId)
    .eq("status", "active");
  for (const e of enr ?? []) {
    await db.rpc("recompute_attendance_score", { p_class_id: classId, p_student_id: e.student_id });
  }
  await db.from("notifications").delete().eq("title", "Absensi pertemuan 16 dibuka");
}

export async function rinaRecordAt16() {
  const db = adminDb();
  const classId = await rinaClassId();
  const { data } = await db
    .from("attendance_records")
    .select("status, method, attendance_sessions!inner(class_id, meeting_number)")
    .eq("student_id", RINA_ID)
    .eq("attendance_sessions.class_id", classId)
    .eq("attendance_sessions.meeting_number", 16)
    .maybeSingle();
  return data;
}

export async function e2eMaterialsOrder() {
  const db = adminDb();
  const classId = await rinaClassId();
  const { data } = await db
    .from("materials")
    .select("title, sort_order, storage_path")
    .eq("class_id", classId)
    .eq("meeting_number", 16)
    .like("title", `${E2E_LECTURER_PREFIX}%`)
    .order("sort_order");
  return data ?? [];
}

// ---------------------------------------------------------------- Fase 5.7: admin

export const E2E_ADMIN = {
  period: "20263",
  course: "EUJ901",
  faculty: "E2EF",
  program: "E2EP",
  announcement: "E2E Admin Pengumuman",
  emailPrefix: "e2e.admin.",
} as const;

/** Bersihkan artefak uji admin & kembalikan periode aktif ke 20261. */
export async function cleanupAdminArtifacts() {
  const db = adminDb();
  const { data: course } = await db.from("courses").select("id").eq("code", E2E_ADMIN.course).maybeSingle();
  if (course) {
    await db.from("course_classes").delete().eq("course_id", course.id);
    await db.from("courses").delete().eq("id", course.id);
  }
  await db.from("academic_periods").update({ is_active: false }).eq("code", E2E_ADMIN.period);
  const { data: active } = await db.from("academic_periods").select("id").eq("is_active", true).maybeSingle();
  if (!active) await db.from("academic_periods").update({ is_active: true }).eq("code", "20261");
  await db.from("academic_periods").delete().eq("code", E2E_ADMIN.period);
  await db.from("study_programs").delete().eq("code", E2E_ADMIN.program);
  await db.from("faculties").delete().eq("code", E2E_ADMIN.faculty);
  await db.from("announcements").delete().is("class_id", null).like("title", `${E2E_ADMIN.announcement}%`);
  const { data: users } = await db.from("profiles").select("id").like("email", `${E2E_ADMIN.emailPrefix}%`);
  for (const u of users ?? []) await db.auth.admin.deleteUser(u.id);
}

export async function activePeriodCode() {
  const { data } = await adminDb().from("academic_periods").select("code").eq("is_active", true).single();
  return data?.code;
}

export async function profileByEmail(email: string) {
  const { data } = await adminDb()
    .from("profiles")
    .select("id, role, nim, advisor_id, full_name")
    .eq("email", email)
    .maybeSingle();
  return data;
}

/** Pindahkan sementara kelas PIF505 A (diampu d1) ke hari ini (WIB) — kembalikan dengan fungsi yang dikembalikan. */
export async function moveLecturerClassToToday() {
  const db = adminDb();
  const day = WIB_DAYS[new Date(Date.now() + 7 * 3_600_000).getUTCDay()];
  const classId = await rinaClassId();
  const { data, error } = await db
    .from("course_classes")
    .select("day, start_time, end_time")
    .eq("id", classId)
    .single();
  if (error) throw error;
  const original = data;
  if (day && day !== "minggu" && day !== original.day) {
    const { error: e } = await db
      .from("course_classes")
      .update({ day, start_time: "20:00", end_time: "21:00" })
      .eq("id", classId);
    if (e) throw e;
  }
  return {
    classId,
    restore: async () => {
      const { error: e } = await db.from("course_classes").update(original).eq("id", classId);
      if (e) throw e;
    },
  };
}

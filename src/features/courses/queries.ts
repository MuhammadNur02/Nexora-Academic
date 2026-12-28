import "server-only";

import { formatInTimeZone } from "date-fns-tz";

import { siteConfig } from "@/config/site";
import { nextClassId, nowTimeWib } from "@/lib/schedule";
import { parseSyllabus } from "@/lib/syllabus";

import type { CurrentProfile } from "@/lib/auth";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";
import type { Enums } from "@/types/database.types";

import { MEETINGS } from "./constants";

export { MEETINGS };
const SIGNED_URL_TTL = 3600; // FR-MAT-03: berlaku 1 jam

async function activePeriod(supabase: ServerSupabase) {
  const { data, error } = await supabase
    .from("academic_periods")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Pertemuan yang sudah selesai per kelas (sesi absensi ditutup). */
async function heldMeetings(supabase: ServerSupabase, periodId: string) {
  const { data, error } = await supabase.rpc("my_attendance", { p_period_id: periodId });
  if (error) throw error;
  const map = new Map<string, Set<number>>();
  for (const r of data ?? []) {
    if (!r.is_closed) continue;
    const s = map.get(r.class_id) ?? new Set<number>();
    s.add(r.meeting_number);
    map.set(r.class_id, s);
  }
  return map;
}

const CLASS_SELECT =
  "id, class_name, day, start_time, end_time, room, lecturer:profiles!lecturer_id(full_name, email), courses(code, name, credits, description, syllabus)" as const;

/** FR-MAT-01: kelas aktif mahasiswa + progres pertemuan. */
export async function getStudentClasses(profile: CurrentProfile) {
  const supabase = await createClient();
  const period = await activePeriod(supabase);
  if (!period) return { period: null, classes: [], nextId: null };

  const [enrollments, held] = await Promise.all([
    supabase
      .from("enrollments")
      .select(`course_classes!inner(${CLASS_SELECT}, period_id)`)
      .eq("student_id", profile.id)
      .eq("status", "active")
      .eq("course_classes.period_id", period.id),
    heldMeetings(supabase, period.id),
  ]);
  if (enrollments.error) throw enrollments.error;

  const classes = (enrollments.data ?? [])
    .map(({ course_classes: c }) => ({
      id: c.id,
      className: c.class_name,
      day: c.day,
      startTime: c.start_time,
      endTime: c.end_time,
      room: c.room,
      lecturer: c.lecturer?.full_name ?? null,
      courseCode: c.courses?.code ?? "",
      courseName: c.courses?.name ?? "",
      credits: c.courses?.credits ?? 0,
      held: held.get(c.id)?.size ?? 0,
    }))
    .sort((a, b) => a.courseCode.localeCompare(b.courseCode));

  const now = new Date();
  const nextId = nextClassId(
    classes,
    Number(formatInTimeZone(now, siteConfig.timeZone, "i")),
    nowTimeWib(now),
  );
  return { period, classes, nextId };
}

/** Kelas hanya bisa dibuka oleh pesertanya. course_classes terbaca umum (untuk KRS), jadi cek eksplisit. */
async function loadEnrolledClass(supabase: ServerSupabase, profile: CurrentProfile, classId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .select(`course_classes!inner(${CLASS_SELECT}, period_id)`)
    .eq("student_id", profile.id)
    .eq("class_id", classId)
    .in("status", ["active", "completed"])
    .maybeSingle();
  if (error) throw error;
  return data?.course_classes ?? null;
}

async function meetingsWithMaterials(supabase: ServerSupabase, classId: string) {
  const { data, error } = await supabase.from("materials").select("meeting_number").eq("class_id", classId);
  if (error) throw error;
  return [...new Set((data ?? []).map((m) => m.meeting_number))].sort((a, b) => a - b);
}

export type ClassDetail = NonNullable<Awaited<ReturnType<typeof getClassDetail>>>;

/** FR-MAT-02: silabus, dosen, pengumuman kelas, tugas kelas. */
export async function getClassDetail(profile: CurrentProfile, classId: string) {
  const supabase = await createClient();
  const c = await loadEnrolledClass(supabase, profile, classId);
  if (!c) return null;

  const [withMaterials, announcements, assignments, held] = await Promise.all([
    meetingsWithMaterials(supabase, classId),
    supabase
      .from("announcements")
      .select("id, title, body, is_pinned, published_at")
      .eq("class_id", classId)
      .lte("published_at", new Date().toISOString())
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(5),
    supabase
      .from("assignments")
      .select("id, title, due_at, submissions(status)")
      .eq("class_id", classId)
      .eq("is_published", true)
      .eq("submissions.student_id", profile.id)
      .order("due_at", { ascending: true }),
    c.period_id ? heldMeetings(supabase, c.period_id) : Promise.resolve(new Map<string, Set<number>>()),
  ]);
  if (announcements.error) throw announcements.error;
  if (assignments.error) throw assignments.error;

  return {
    id: c.id,
    className: c.class_name,
    day: c.day,
    startTime: c.start_time,
    endTime: c.end_time,
    room: c.room,
    lecturer: c.lecturer,
    courseCode: c.courses?.code ?? "",
    courseName: c.courses?.name ?? "",
    credits: c.courses?.credits ?? 0,
    description: c.courses?.description ?? null,
    syllabus: parseSyllabus(c.courses?.syllabus),
    withMaterials,
    held: [...(held.get(c.id) ?? [])],
    announcements: announcements.data ?? [],
    assignments: (assignments.data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      dueAt: a.due_at,
      status: a.submissions[0]?.status ?? ("pending" as const),
    })),
  };
}

export type MeetingMaterial = {
  id: string;
  title: string;
  description: string | null;
  type: Enums<"material_type">;
  fileName: string | null;
  fileSize: number | null;
  externalUrl: string | null;
  /** Signed URL (1 jam) untuk materi di Storage */
  fileUrl: string | null;
  downloadUrl: string | null;
};

/** FR-MAT-03/04: materi satu pertemuan + navigasi. */
export async function getMeeting(profile: CurrentProfile, classId: string, meeting: number) {
  const supabase = await createClient();
  const c = await loadEnrolledClass(supabase, profile, classId);
  if (!c) return null;

  const [rows, withMaterials] = await Promise.all([
    supabase
      .from("materials")
      .select("id, title, description, type, storage_path, external_url, file_name, file_size")
      .eq("class_id", classId)
      .eq("meeting_number", meeting)
      .order("sort_order")
      .order("created_at"),
    meetingsWithMaterials(supabase, classId),
  ]);
  if (rows.error) throw rows.error;

  const storage = supabase.storage.from("materials");
  const materials: MeetingMaterial[] = await Promise.all(
    (rows.data ?? []).map(async (m) => {
      let fileUrl: string | null = null;
      let downloadUrl: string | null = null;
      if (m.storage_path) {
        const [view, dl] = await Promise.all([
          storage.createSignedUrl(m.storage_path, SIGNED_URL_TTL),
          storage.createSignedUrl(m.storage_path, SIGNED_URL_TTL, { download: m.file_name ?? true }),
        ]);
        fileUrl = view.data?.signedUrl ?? null;
        downloadUrl = dl.data?.signedUrl ?? null;
      }
      return {
        id: m.id,
        title: m.title,
        description: m.description,
        type: m.type,
        fileName: m.file_name,
        fileSize: m.file_size,
        externalUrl: m.external_url,
        fileUrl,
        downloadUrl,
      };
    }),
  );

  const syllabus = parseSyllabus(c.courses?.syllabus);
  return {
    classId: c.id,
    className: c.class_name,
    courseCode: c.courses?.code ?? "",
    courseName: c.courses?.name ?? "",
    meeting,
    topic: syllabus.find((s) => s.meeting === meeting)?.topic ?? null,
    materials,
    withMaterials,
  };
}

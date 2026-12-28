"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { manualStatusSchema, openSessionSchema } from "./attendance-rules";
import { assertLecturer } from "./guard";

/** FR-KAB-01 — buka (atau buka ulang) sesi pertemuan; token 6 karakter dibuat DB. */
export const openAttendanceSessionAction = createAction({
  schema: openSessionSchema,
  roles: ["dosen"],
  handler: async ({ classId, meeting, minutes, topic }, { supabase, userId }) => {
    await assertLecturer(supabase, classId, userId);
    const { data, error } = await supabase.rpc("open_attendance_session", {
      p_class_id: classId,
      p_meeting: meeting,
      p_minutes: minutes,
      p_topic: topic || undefined,
    });
    if (error) throw error;
    refresh();
    return { id: data.id };
  },
});

const sessionIdSchema = z.object({ sessionId: z.uuid() });

export const extendAttendanceSessionAction = createAction({
  schema: sessionIdSchema.extend({ minutes: z.number().int().min(1).max(30) }),
  roles: ["dosen"],
  handler: async ({ sessionId, minutes }, { supabase }) => {
    const { data, error } = await supabase.rpc("extend_attendance_session", {
      p_session_id: sessionId,
      p_minutes: minutes,
    });
    if (error) throw error;
    refresh();
    return { expiresAt: data.expires_at };
  },
});

export const regenerateAttendanceTokenAction = createAction({
  schema: sessionIdSchema,
  roles: ["dosen"],
  handler: async ({ sessionId }, { supabase }) => {
    const { data, error } = await supabase.rpc("regenerate_attendance_token", { p_session_id: sessionId });
    if (error) throw error;
    refresh();
    return { token: data.token };
  },
});

/** Tutup sesi: peserta yang belum check-in otomatis alpha, nilai kehadiran dihitung ulang. */
export const closeAttendanceSessionAction = createAction({
  schema: sessionIdSchema,
  roles: ["dosen"],
  handler: async ({ sessionId }, { supabase }) => {
    const { error } = await supabase.rpc("close_attendance_session", { p_session_id: sessionId });
    if (error) throw error;
    refresh();
    return null;
  },
});

/** FR-KAB-05 — ubah status manual (izin/sakit/hadir/alpha). Trigger DB mencatat audit + hitung ulang. */
export const setAttendanceStatusAction = createAction({
  schema: manualStatusSchema,
  roles: ["dosen"],
  handler: async ({ sessionId, studentId, status, note }, { supabase, userId }) => {
    const { data: s, error: sErr } = await supabase
      .from("attendance_sessions")
      .select("class_id")
      .eq("id", sessionId)
      .maybeSingle();
    if (sErr) throw sErr;
    if (!s) throw new UserFacingError("Sesi tidak ditemukan");
    await assertLecturer(supabase, s.class_id, userId);
    const { data: enrolled } = await supabase
      .from("enrollments")
      .select("id")
      .eq("class_id", s.class_id)
      .eq("student_id", studentId)
      .eq("status", "active")
      .maybeSingle();
    if (!enrolled) throw new UserFacingError("Mahasiswa bukan peserta kelas ini");
    const { error } = await supabase.from("attendance_records").upsert(
      {
        session_id: sessionId,
        student_id: studentId,
        status,
        method: "manual",
        note: note || null,
        updated_by: userId,
        checked_in_at: status === "hadir" ? new Date().toISOString() : null,
      },
      { onConflict: "session_id,student_id" },
    );
    if (error) throw error;
    refresh();
    return null;
  },
});

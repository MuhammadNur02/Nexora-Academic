"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { fromWibInput } from "@/features/teaching/assignment-rules";
import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import {
  campusAnnouncementSchema,
  classSchema,
  courseSchema,
  facultySchema,
  periodSchema,
  programSchema,
  syllabusFromText,
} from "./schemas";

/**
 * CRUD master data oleh Admin Akademik — memakai sesi admin (RLS admin_write),
 * BUKAN service role. Bentrok jadwal & peran pengampu dicek trigger DB.
 */
const admin = { roles: ["admin" as const] };
const idSchema = z.object({ id: z.uuid() });

async function done<T>(p: PromiseLike<{ error: unknown; data?: T }>, notFoundMsg?: string) {
  const { error, data } = await p;
  if (error) throw error;
  if (notFoundMsg && Array.isArray(data) && data.length === 0) throw new UserFacingError(notFoundMsg);
  refresh();
  return null;
}

// ---------------------------------------------------------------- Periode
export const savePeriodAction = createAction({
  schema: periodSchema,
  ...admin,
  handler: async (p, { supabase }) => {
    const row = {
      code: p.code,
      academic_year: p.academicYear,
      semester: p.semester,
      name: p.name,
      start_date: p.startDate,
      end_date: p.endDate,
      krs_open_at: fromWibInput(p.krsOpenAt) ?? "",
      krs_close_at: fromWibInput(p.krsCloseAt) ?? "",
    };
    return p.id
      ? done(
          supabase.from("academic_periods").update(row).eq("id", p.id).select("id"),
          "Periode tidak ditemukan",
        )
      : done(supabase.from("academic_periods").insert(row));
  },
});

export const activatePeriodAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) => done(supabase.rpc("set_active_period", { p_period_id: id })),
});

export const deletePeriodAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) => {
    const { data } = await supabase.from("academic_periods").select("is_active").eq("id", id).maybeSingle();
    if (data?.is_active) throw new UserFacingError("Periode aktif tidak dapat dihapus");
    return done(
      supabase.from("academic_periods").delete().eq("id", id).select("id"),
      "Periode tidak ditemukan",
    );
  },
});

// ---------------------------------------------------------------- Fakultas & prodi
export const saveFacultyAction = createAction({
  schema: facultySchema,
  ...admin,
  handler: async ({ id, code, name }, { supabase }) =>
    id
      ? done(
          supabase.from("faculties").update({ code, name }).eq("id", id).select("id"),
          "Fakultas tidak ditemukan",
        )
      : done(supabase.from("faculties").insert({ code, name })),
});

export const deleteFacultyAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) =>
    done(supabase.from("faculties").delete().eq("id", id).select("id"), "Fakultas tidak ditemukan"),
});

export const saveProgramAction = createAction({
  schema: programSchema,
  ...admin,
  handler: async (p, { supabase }) => {
    const row = {
      faculty_id: p.facultyId,
      code: p.code,
      name: p.name,
      degree: p.degree,
      total_credits: p.totalCredits,
    };
    return p.id
      ? done(supabase.from("study_programs").update(row).eq("id", p.id).select("id"), "Prodi tidak ditemukan")
      : done(supabase.from("study_programs").insert(row));
  },
});

export const deleteProgramAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) =>
    done(supabase.from("study_programs").delete().eq("id", id).select("id"), "Prodi tidak ditemukan"),
});

// ---------------------------------------------------------------- Mata kuliah
export const saveCourseAction = createAction({
  schema: courseSchema,
  ...admin,
  handler: async (c, { supabase }) => {
    const row = {
      study_program_id: c.studyProgramId,
      code: c.code,
      name: c.name,
      credits: c.credits,
      recommended_semester: c.recommendedSemester,
      description: c.description || null,
      syllabus: syllabusFromText(c.syllabusText),
    };
    return c.id
      ? done(supabase.from("courses").update(row).eq("id", c.id).select("id"), "Mata kuliah tidak ditemukan")
      : done(supabase.from("courses").insert(row));
  },
});

export const deleteCourseAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) =>
    done(supabase.from("courses").delete().eq("id", id).select("id"), "Mata kuliah tidak ditemukan"),
});

// ---------------------------------------------------------------- Penawaran kelas
export const saveClassAction = createAction({
  schema: classSchema,
  ...admin,
  handler: async (c, { supabase }) => {
    const row = {
      course_id: c.courseId,
      period_id: c.periodId,
      lecturer_id: c.lecturerId,
      class_name: c.className,
      day: c.day as "senin",
      start_time: c.startTime,
      end_time: c.endTime,
      room: c.room,
      capacity: c.capacity,
    };
    if (c.id) {
      const { count } = await supabase
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("class_id", c.id)
        .eq("status", "active");
      if ((count ?? 0) > c.capacity)
        throw new UserFacingError(`Kapasitas tidak boleh di bawah ${count} peserta aktif`);
      return done(
        supabase.from("course_classes").update(row).eq("id", c.id).select("id"),
        "Kelas tidak ditemukan",
      );
    }
    return done(supabase.from("course_classes").insert(row));
  },
});

export const deleteClassAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) => {
    const { count } = await supabase
      .from("krs_items")
      .select("class_id", { count: "exact", head: true })
      .eq("class_id", id);
    if (count) throw new UserFacingError("Kelas sudah dipilih di KRS mahasiswa — tidak dapat dihapus");
    return done(supabase.from("course_classes").delete().eq("id", id).select("id"), "Kelas tidak ditemukan");
  },
});

// ---------------------------------------------------------------- Pengumuman kampus
export const saveCampusAnnouncementAction = createAction({
  schema: campusAnnouncementSchema,
  ...admin,
  handler: async (a, { supabase, userId }) => {
    const row = { title: a.title, body: a.body, audience: a.audience, is_pinned: a.pinned };
    return a.id
      ? done(
          supabase.from("announcements").update(row).eq("id", a.id).is("class_id", null).select("id"),
          "Pengumuman tidak ditemukan",
        )
      : done(supabase.from("announcements").insert({ ...row, class_id: null, author_id: userId }));
  },
});

export const deleteCampusAnnouncementAction = createAction({
  schema: idSchema,
  ...admin,
  handler: async ({ id }, { supabase }) =>
    done(
      supabase.from("announcements").delete().eq("id", id).is("class_id", null).select("id"),
      "Pengumuman tidak ditemukan",
    ),
});

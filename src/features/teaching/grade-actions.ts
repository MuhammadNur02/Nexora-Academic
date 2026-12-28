"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import type { TablesUpdate } from "@/types/database.types";

import { gradeUpdateSchema } from "./grade-rules";
import { assertLecturer } from "./guard";

/** Baris nilai milik kelas yang diampu (RLS lecturer_update tetap penentu akhir). */
async function classGradeIds(supabase: Parameters<typeof assertLecturer>[0], classId: string) {
  const { data, error } = await supabase
    .from("grades")
    .select("id, is_finalized, enrollments!inner(class_id)")
    .eq("enrollments.class_id", classId);
  if (error) throw error;
  return new Map(data.map((g) => [g.id, g.is_finalized]));
}

/**
 * Simpan satu atau banyak sel (inline edit, tempel TSV, impor CSV).
 * Mengisi nilai Tugas otomatis mengaktifkan override (diaudit oleh trigger DB).
 */
export const updateGradesAction = createAction({
  schema: gradeUpdateSchema,
  roles: ["dosen"],
  handler: async ({ classId, items }, { supabase, userId }) => {
    await assertLecturer(supabase, classId, userId);
    const owned = await classGradeIds(supabase, classId);
    const bad = items.find((i) => !owned.has(i.gradeId));
    if (bad) throw new UserFacingError("Ada baris nilai yang bukan milik kelas ini");
    if (items.some((i) => owned.get(i.gradeId))) {
      throw new UserFacingError("Nilai yang sudah difinalisasi tidak dapat diubah");
    }
    const results = await Promise.all(
      items.map((i) => {
        const patch: TablesUpdate<"grades"> = {};
        if (i.mid !== undefined) patch.mid_score = i.mid;
        if (i.final !== undefined) patch.final_score = i.final;
        if (i.assignment !== undefined) {
          patch.assignment_override = true;
          patch.assignment_score = i.assignment;
        }
        return supabase.from("grades").update(patch).eq("id", i.gradeId);
      }),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    refresh();
    return { saved: items.length };
  },
});

/** Kembalikan nilai Tugas ke rata-rata otomatis (trigger after_grade_override menghitung ulang). */
export const resetAssignmentOverrideAction = createAction({
  schema: z.object({ classId: z.uuid(), gradeId: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ classId, gradeId }, { supabase, userId }) => {
    await assertLecturer(supabase, classId, userId);
    const owned = await classGradeIds(supabase, classId);
    if (!owned.has(gradeId)) throw new UserFacingError("Baris nilai tidak ditemukan");
    if (owned.get(gradeId)) throw new UserFacingError("Nilai sudah difinalisasi");
    const { error } = await supabase.from("grades").update({ assignment_override: false }).eq("id", gradeId);
    if (error) throw error;
    refresh();
    return null;
  },
});

/** FR-NIL-04 — finalisasi seluruh nilai kelas; mahasiswa dinotifikasi (trigger notify_grade_finalized). */
export const finalizeGradesAction = createAction({
  schema: z.object({ classId: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ classId }, { supabase, userId }) => {
    await assertLecturer(supabase, classId, userId);
    const { data, error } = await supabase
      .from("grades")
      .select("id, mid_score, final_score, is_finalized, enrollments!inner(class_id, status)")
      .eq("enrollments.class_id", classId)
      .eq("enrollments.status", "active");
    if (error) throw error;
    const open = data.filter((g) => !g.is_finalized);
    if (!open.length) throw new UserFacingError("Semua nilai sudah final");
    const incomplete = open.filter((g) => g.mid_score === null || g.final_score === null).length;
    if (incomplete) throw new UserFacingError(`${incomplete} mahasiswa belum memiliki nilai UTS/UAS`);
    const { error: upErr } = await supabase
      .from("grades")
      .update({ is_finalized: true })
      .in(
        "id",
        open.map((g) => g.id),
      );
    if (upErr) throw upErr;
    refresh();
    return { finalized: open.length };
  },
});

"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { assignmentFormSchema, fromWibInput, gradeSubmissionSchema } from "./assignment-rules";
import { assertAssignmentLecturer, assertLecturer } from "./guard";

function toRow(input: z.infer<typeof assignmentFormSchema>) {
  const due = fromWibInput(input.dueAt);
  if (!due) throw new UserFacingError("Tanggal tenggat tidak valid");
  return {
    title: input.title,
    instructions: input.instructions,
    meeting_number: input.meeting,
    due_at: due,
    max_score: input.maxScore,
    weight: input.weight,
    allowed_extensions: [...new Set(input.allowedExtensions)],
    max_file_mb: input.maxFileMb,
    allow_late: input.allowLate,
    is_published: input.isPublished,
  };
}

/** Buat tugas → bila dipublikasikan, trigger notify_assignment_published mengabari peserta. */
export const createAssignmentAction = createAction({
  schema: assignmentFormSchema,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    const { data, error } = await supabase
      .from("assignments")
      .insert({ ...toRow(input), class_id: input.classId, created_by: userId })
      .select("id")
      .single();
    if (error) throw error;
    refresh();
    return { id: data.id };
  },
});

export const updateAssignmentAction = createAction({
  schema: assignmentFormSchema.extend({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    const a = await assertAssignmentLecturer(supabase, input.id, userId);
    if (a.classId !== input.classId) throw new UserFacingError("Tugas bukan milik kelas ini");
    const { data: graded } = await supabase
      .from("submissions")
      .select("score")
      .eq("assignment_id", input.id)
      .gt("score", input.maxScore)
      .limit(1);
    if (graded?.length) {
      throw new UserFacingError("Skor maksimal tidak boleh lebih kecil dari skor yang sudah diberikan");
    }
    const { error } = await supabase.from("assignments").update(toRow(input)).eq("id", input.id);
    if (error) throw error;
    refresh();
    return { id: input.id };
  },
});

export const setAssignmentPublishedAction = createAction({
  schema: z.object({ id: z.uuid(), published: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ id, published }, { supabase, userId }) => {
    await assertAssignmentLecturer(supabase, id, userId);
    if (!published) {
      const { count } = await supabase
        .from("submissions")
        .select("id", { count: "exact", head: true })
        .eq("assignment_id", id);
      if (count) throw new UserFacingError("Tugas yang sudah dikumpulkan tidak dapat disembunyikan");
    }
    const { error } = await supabase.from("assignments").update({ is_published: published }).eq("id", id);
    if (error) throw error;
    refresh();
    return null;
  },
});

/** Policy lecturer_delete_without_submissions: hanya tugas tanpa pengumpulan yang bisa dihapus. */
export const deleteAssignmentAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ id }, { supabase, userId }) => {
    await assertAssignmentLecturer(supabase, id, userId);
    const { data, error } = await supabase.from("assignments").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Tugas yang sudah memiliki pengumpulan tidak dapat dihapus");
    refresh();
    return null;
  },
});

/** Simpan skor & feedback. Trigger handle_submission menandai graded + menghitung ulang nilai tugas. */
export const gradeSubmissionAction = createAction({
  schema: gradeSubmissionSchema,
  roles: ["dosen"],
  handler: async ({ submissionId, score, feedback }, { supabase, userId }) => {
    const { data: sub, error: sErr } = await supabase
      .from("submissions")
      .select("assignment_id")
      .eq("id", submissionId)
      .maybeSingle();
    if (sErr) throw sErr;
    if (!sub) throw new UserFacingError("Pengumpulan tidak ditemukan");
    const a = await assertAssignmentLecturer(supabase, sub.assignment_id, userId);
    if (score > a.maxScore) throw new UserFacingError(`Skor maksimal ${a.maxScore}`);
    const { error } = await supabase
      .from("submissions")
      .update({ score, feedback: feedback || null })
      .eq("id", submissionId);
    if (error) throw error;
    refresh();
    return null;
  },
});

/** Signed URL 2 menit untuk pratinjau / unduh berkas mahasiswa (policy submissions_lecturer_read). */
export const getSubmissionPreviewUrlAction = createAction({
  schema: z.object({ submissionId: z.uuid(), download: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ submissionId, download }, { supabase, userId }) => {
    const { data: sub, error } = await supabase
      .from("submissions")
      .select("assignment_id, storage_path, file_name")
      .eq("id", submissionId)
      .maybeSingle();
    if (error) throw error;
    if (!sub) throw new UserFacingError("Pengumpulan tidak ditemukan");
    await assertAssignmentLecturer(supabase, sub.assignment_id, userId);
    const { data, error: urlErr } = await supabase.storage
      .from("submissions")
      .createSignedUrl(sub.storage_path, 120, download ? { download: sub.file_name } : undefined);
    if (urlErr || !data) throw new UserFacingError("Berkas tidak ditemukan di penyimpanan");
    return { url: data.signedUrl };
  },
});

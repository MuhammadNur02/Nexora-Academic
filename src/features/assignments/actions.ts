"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { storedFileMatches } from "@/lib/storage-sniff";
import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import type { ServerSupabase } from "@/lib/supabase/server";

import {
  EXTENSION_MIME,
  fileExtension,
  isOwnSubmissionPath,
  submissionPath,
  submissionWindow,
  validateSubmissionFile,
} from "./rules";

const BUCKET = "submissions";

async function loadAssignment(supabase: ServerSupabase, assignmentId: string, studentId: string) {
  const [a, s] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, due_at, allow_late, allowed_extensions, max_file_mb")
      .eq("id", assignmentId)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("submissions")
      .select("id, status, storage_path")
      .eq("assignment_id", assignmentId)
      .eq("student_id", studentId)
      .maybeSingle(),
  ]);
  if (a.error) throw a.error;
  if (s.error) throw s.error;
  if (!a.data) throw new UserFacingError("Tugas tidak ditemukan");

  const win = submissionWindow(
    { dueAt: a.data.due_at, allowLate: a.data.allow_late },
    s.data?.status ?? "pending",
    Date.now(),
  );
  if (win.reason === "graded") throw new UserFacingError("Tugas sudah dinilai, tidak dapat diubah");
  if (win.reason === "closed") throw new UserFacingError("Batas waktu pengumpulan telah lewat");

  return {
    assignment: a.data,
    existing: s.data,
    rules: { allowedExtensions: a.data.allowed_extensions, maxFileMb: a.data.max_file_mb },
  };
}

const fileMeta = z.object({
  assignmentId: z.uuid(),
  fileName: z.string().trim().min(1).max(200),
  fileSize: z.number().int().positive(),
  mimeType: z.string().max(200),
});

/**
 * Langkah 1 (FR-TGS-03): validasi lapis 2 lalu buat signed upload URL dengan sesi mahasiswa
 * (policy storage `submissions_student_insert` tetap berlaku — tanpa service role).
 */
export const prepareSubmissionUploadAction = createAction({
  schema: fileMeta,
  roles: ["mahasiswa"],
  handler: async (input, { supabase, userId }) => {
    const { rules } = await loadAssignment(supabase, input.assignmentId, userId);
    const invalid = validateSubmissionFile(
      { name: input.fileName, size: input.fileSize, type: input.mimeType },
      rules,
    );
    if (invalid) throw new UserFacingError(invalid);

    const path = submissionPath(input.assignmentId, userId, input.fileName);
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error) throw new UserFacingError("Gagal menyiapkan unggahan. Coba lagi.");
    return { path, signedUrl: data.signedUrl };
  },
});

/**
 * Langkah 2: setelah file terunggah — cek objek nyata di Storage (ukuran & MIME), simpan submission
 * (trigger DB menentukan submitted/late & menolak bila deadline tertutup), lalu hapus file lama.
 */
export const submitAssignmentAction = createAction({
  schema: z.object({
    assignmentId: z.uuid(),
    path: z.string().max(400),
    fileName: z.string().trim().min(1).max(200),
    note: z.string().trim().max(1000).optional(),
  }),
  roles: ["mahasiswa"],
  handler: async (input, { supabase, userId }) => {
    if (!isOwnSubmissionPath(input.path, input.assignmentId, userId)) {
      throw new UserFacingError("Berkas tidak valid");
    }
    const storage = supabase.storage.from(BUCKET);
    const discard = () => storage.remove([input.path]);

    try {
      const { rules, existing } = await loadAssignment(supabase, input.assignmentId, userId);

      const { data: info, error: infoErr } = await storage.info(input.path);
      if (infoErr || !info) throw new UserFacingError("Berkas belum terunggah. Coba unggah ulang.");
      const size = info.size ?? 0;
      const mime = info.contentType ?? "";
      const ext = fileExtension(input.fileName);
      if (fileExtension(input.path) !== ext || !EXTENSION_MIME[ext]?.includes(mime)) {
        throw new UserFacingError("Tipe file tidak diizinkan");
      }
      if (!(await storedFileMatches(supabase, BUCKET, input.path, ext))) {
        throw new UserFacingError("Isi file tidak sesuai dengan formatnya");
      }
      const invalid = validateSubmissionFile({ name: input.fileName, size, type: mime }, rules);
      if (invalid) throw new UserFacingError(invalid);

      const { data: saved, error } = await supabase
        .from("submissions")
        .upsert(
          {
            assignment_id: input.assignmentId,
            student_id: userId,
            storage_path: input.path,
            file_name: input.fileName,
            file_size: size,
            mime_type: mime,
            note: input.note || null,
          },
          { onConflict: "assignment_id,student_id" },
        )
        .select("status, attempt")
        .single();
      if (error) throw error;

      // FR-TGS-05: file lama dihapus setelah submission baru tersimpan
      if (existing?.storage_path && existing.storage_path !== input.path) {
        await storage.remove([existing.storage_path]);
      }
      refresh();
      return { status: saved.status, attempt: saved.attempt };
    } catch (e) {
      await discard(); // jangan tinggalkan objek yatim di Storage
      throw e;
    }
  },
});

/** Unduh berkas sendiri: signed URL berumur pendek (policy `submissions_student_read`). */
export const getSubmissionFileUrlAction = createAction({
  schema: z.object({ assignmentId: z.uuid() }),
  roles: ["mahasiswa"],
  handler: async ({ assignmentId }, { supabase, userId }) => {
    const { data: sub, error } = await supabase
      .from("submissions")
      .select("storage_path, file_name")
      .eq("assignment_id", assignmentId)
      .eq("student_id", userId)
      .maybeSingle();
    if (error) throw error;
    if (!sub) throw new UserFacingError("Belum ada berkas yang dikumpulkan");
    const { data, error: urlErr } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(sub.storage_path, 60, { download: sub.file_name });
    if (urlErr || !data) throw new UserFacingError("Berkas tidak ditemukan di penyimpanan");
    return { url: data.signedUrl };
  },
});

"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { storedFileMatches } from "@/lib/storage-sniff";
import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import type { ServerSupabase } from "@/lib/supabase/server";

import { assertLecturer } from "./guard";

import {
  announcementSchema,
  isMaterialPathOf,
  linkMaterialSchema,
  MATERIAL_FILE_TYPES,
  MATERIAL_MAX_BYTES,
  materialExt,
  materialPath,
  meetingSchema,
  validateMaterialFile,
  weightsSchema,
} from "./rules";

const BUCKET = "materials";

async function nextSortOrder(supabase: ServerSupabase, classId: string, meeting: number) {
  const { data } = await supabase
    .from("materials")
    .select("sort_order")
    .eq("class_id", classId)
    .eq("meeting_number", meeting)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.sort_order ?? -1) + 1;
}

// ---------------------------------------------------------------- Materi (FR-KLS-01/02)

const fileMeta = z.object({
  classId: z.uuid(),
  meeting: meetingSchema,
  fileName: z.string().trim().min(1).max(200),
  fileSize: z.number().int().positive(),
  mimeType: z.string().max(200),
});

/** Langkah 1: validasi + signed upload URL dengan sesi dosen (policy materials_lecturer_insert). */
export const prepareMaterialUploadAction = createAction({
  schema: fileMeta,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    const invalid = validateMaterialFile({
      name: input.fileName,
      size: input.fileSize,
      type: input.mimeType,
    });
    if (invalid) throw new UserFacingError(invalid);
    const path = materialPath(input.classId, input.meeting, input.fileName, crypto.randomUUID());
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error) throw new UserFacingError("Gagal menyiapkan unggahan. Coba lagi.");
    return { path, signedUrl: data.signedUrl };
  },
});

/** Langkah 2: verifikasi objek di Storage (ukuran & MIME asli), lalu simpan baris materi. */
export const createFileMaterialAction = createAction({
  schema: z.object({
    classId: z.uuid(),
    meeting: meetingSchema,
    path: z.string().max(400),
    fileName: z.string().trim().min(1).max(200),
    title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
    description: z.string().trim().max(2000).optional(),
  }),
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    if (!isMaterialPathOf(input.path, input.classId, input.meeting)) {
      throw new UserFacingError("Lokasi file tidak valid");
    }
    const bucket = supabase.storage.from(BUCKET);
    const discard = () => bucket.remove([input.path]);
    const { data: info, error: infoErr } = await bucket.info(input.path);
    if (infoErr || !info) throw new UserFacingError("File tidak ditemukan. Unggah ulang.");
    const ext = materialExt(input.fileName);
    const allowed: readonly string[] = ext ? MATERIAL_FILE_TYPES[ext].mime : [];
    if (!ext || !allowed.includes(info.contentType ?? "") || !info.size || info.size > MATERIAL_MAX_BYTES) {
      await discard();
      throw new UserFacingError("File tidak sesuai aturan (PDF/PPT/DOC, maks. 50 MB)");
    }
    if (!(await storedFileMatches(supabase, BUCKET, input.path, ext))) {
      await discard();
      throw new UserFacingError("Isi file tidak sesuai dengan formatnya");
    }
    const { error } = await supabase.from("materials").insert({
      class_id: input.classId,
      meeting_number: input.meeting,
      title: input.title,
      description: input.description || null,
      type: MATERIAL_FILE_TYPES[ext].type,
      storage_path: input.path,
      file_name: input.fileName,
      file_size: info.size,
      mime_type: info.contentType,
      sort_order: await nextSortOrder(supabase, input.classId, input.meeting),
      uploaded_by: userId,
    });
    if (error) {
      await discard();
      throw error;
    }
    refresh();
    return null;
  },
});

export const createLinkMaterialAction = createAction({
  schema: linkMaterialSchema,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    const { error } = await supabase.from("materials").insert({
      class_id: input.classId,
      meeting_number: input.meeting,
      title: input.title,
      description: input.description || null,
      type: input.kind,
      external_url: input.url,
      sort_order: await nextSortOrder(supabase, input.classId, input.meeting),
      uploaded_by: userId,
    });
    if (error) throw error;
    refresh();
    return null;
  },
});

export const updateMaterialAction = createAction({
  schema: z.object({
    id: z.uuid(),
    title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
    description: z.string().trim().max(2000).optional(),
  }),
  roles: ["dosen"],
  handler: async ({ id, title, description }, { supabase }) => {
    const { data, error } = await supabase
      .from("materials")
      .update({ title, description: description || null })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Materi tidak ditemukan");
    refresh();
    return null;
  },
});

/** Hapus materi + file Storage-nya (FR-KLS-02). */
export const deleteMaterialAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase.from("materials").delete().eq("id", id).select("storage_path");
    if (error) throw error;
    const row = data[0];
    if (!row) throw new UserFacingError("Materi tidak ditemukan");
    if (row.storage_path) await supabase.storage.from(BUCKET).remove([row.storage_path]);
    refresh();
    return null;
  },
});

/** Urutkan: geser satu langkah di dalam pertemuan yang sama (tukar sort_order dengan tetangga). */
export const moveMaterialAction = createAction({
  schema: z.object({ id: z.uuid(), direction: z.enum(["up", "down"]) }),
  roles: ["dosen"],
  handler: async ({ id, direction }, { supabase }) => {
    const { data: me, error } = await supabase
      .from("materials")
      .select("id, class_id, meeting_number")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!me) throw new UserFacingError("Materi tidak ditemukan");
    const { data: list, error: lErr } = await supabase
      .from("materials")
      .select("id, sort_order, created_at")
      .eq("class_id", me.class_id)
      .eq("meeting_number", me.meeting_number)
      .order("sort_order")
      .order("created_at");
    if (lErr) throw lErr;
    const ids = list.map((m) => m.id);
    const i = ids.indexOf(id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return null;
    [ids[i], ids[j]] = [ids[j] as string, ids[i] as string];
    // Normalisasi sort_order 0..n-1 (sekaligus memperbaiki urutan ganda)
    for (const [idx, mid] of ids.entries()) {
      const { error: uErr } = await supabase.from("materials").update({ sort_order: idx }).eq("id", mid);
      if (uErr) throw uErr;
    }
    refresh();
    return null;
  },
});

// ---------------------------------------------------------------- Pengumuman kelas (FR-KLS-03)

/** Buat pengumuman → trigger notify_class_announcement mengirim notifikasi ke seluruh peserta. */
export const createAnnouncementAction = createAction({
  schema: announcementSchema,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    const { error } = await supabase.from("announcements").insert({
      class_id: input.classId,
      author_id: userId,
      title: input.title,
      body: input.body,
      is_pinned: input.pinned,
    });
    if (error) throw error;
    refresh();
    return null;
  },
});

export const updateAnnouncementAction = createAction({
  schema: announcementSchema.extend({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ id, classId, title, body, pinned }, { supabase }) => {
    const { data, error } = await supabase
      .from("announcements")
      .update({ title, body, is_pinned: pinned })
      .eq("id", id)
      .eq("class_id", classId)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Pengumuman tidak ditemukan");
    refresh();
    return null;
  },
});

export const toggleAnnouncementPinAction = createAction({
  schema: z.object({ id: z.uuid(), pinned: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ id, pinned }, { supabase }) => {
    const { data, error } = await supabase
      .from("announcements")
      .update({ is_pinned: pinned })
      .eq("id", id)
      .not("class_id", "is", null)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Pengumuman tidak ditemukan");
    refresh();
    return null;
  },
});

export const deleteAnnouncementAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id)
      .not("class_id", "is", null)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Pengumuman tidak ditemukan");
    refresh();
    return null;
  },
});

// ---------------------------------------------------------------- Bobot nilai (FR-KLS-05)

/** Trigger protect_class_fields: dosen hanya boleh mengubah kolom bobot; check DB: total = 100. */
export const updateWeightsAction = createAction({
  schema: weightsSchema,
  roles: ["dosen"],
  handler: async (w, { supabase, userId }) => {
    await assertLecturer(supabase, w.classId, userId);
    const { error } = await supabase
      .from("course_classes")
      .update({
        weight_assignment: w.assignment,
        weight_mid: w.mid,
        weight_final: w.final,
        weight_attendance: w.attendance,
      })
      .eq("id", w.classId);
    if (error) throw error;
    // Nilai akhir yang belum final dihitung ulang dengan bobot baru (trigger compute_grade)
    const { data: enr } = await supabase.from("enrollments").select("id").eq("class_id", w.classId);
    const ids = (enr ?? []).map((e) => e.id);
    if (ids.length) {
      await supabase
        .from("grades")
        .update({ updated_at: new Date().toISOString() })
        .in("enrollment_id", ids)
        .eq("is_finalized", false);
    }
    refresh();
    return null;
  },
});

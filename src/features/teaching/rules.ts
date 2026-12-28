import { z } from "zod";

import { fileExtension, safeFileName } from "@/features/assignments/rules";

/**
 * Aturan materi & kelas — dipakai client (lapis 1) dan server action (lapis 2).
 * Lapis 3: bucket `materials` (MIME & 50 MB) + RLS (is_class_lecturer).
 */
export const MATERIAL_MAX_BYTES = 50 * 1024 * 1024;

/** Ekstensi → [tipe materi, MIME yang diterima bucket]. */
export const MATERIAL_FILE_TYPES = {
  pdf: { type: "pdf", mime: ["application/pdf"] },
  ppt: { type: "ppt", mime: ["application/vnd.ms-powerpoint"] },
  pptx: { type: "ppt", mime: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"] },
  doc: { type: "doc", mime: ["application/msword"] },
  docx: { type: "doc", mime: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"] },
} as const satisfies Record<string, { type: "pdf" | "ppt" | "doc"; mime: readonly string[] }>;

type MaterialExt = keyof typeof MATERIAL_FILE_TYPES;

export function materialExt(name: string): MaterialExt | null {
  const ext = fileExtension(name);
  return Object.hasOwn(MATERIAL_FILE_TYPES, ext) ? (ext as MaterialExt) : null;
}

export function validateMaterialFile(file: { name: string; size: number; type: string }): string | null {
  const ext = materialExt(file.name);
  if (!ext) return "Gunakan file PDF, PPT/PPTX, atau DOC/DOCX.";
  const allowed: readonly string[] = MATERIAL_FILE_TYPES[ext].mime;
  if (file.type && !allowed.includes(file.type)) return "Isi file tidak sesuai dengan ekstensinya.";
  if (file.size <= 0) return "File kosong.";
  if (file.size > MATERIAL_MAX_BYTES) return "Ukuran file maksimal 50 MB.";
  return null;
}

export function materialContentType(file: { name: string; type: string }): string {
  const ext = materialExt(file.name);
  if (!ext) return "application/octet-stream";
  const allowed: readonly string[] = MATERIAL_FILE_TYPES[ext].mime;
  return file.type && allowed.includes(file.type) ? file.type : (allowed[0] ?? "application/octet-stream");
}

/** `materials/{classId}/{meeting}/{uuid}-{nama-aman}` — folder pertama = class_id (policy storage). */
export function materialPath(classId: string, meeting: number, fileName: string, id: string): string {
  return `${classId}/${meeting}/${id}-${safeFileName(fileName)}`;
}

export function isMaterialPathOf(path: string, classId: string, meeting: number): boolean {
  const parts = path.split("/");
  return (
    parts.length === 3 &&
    parts[0] === classId &&
    parts[1] === String(meeting) &&
    /^[0-9a-f-]{36}-[A-Za-z0-9._-]+$/.test(parts[2] ?? "")
  );
}

export const meetingSchema = z.coerce.number().int().min(1).max(16);

export const linkMaterialSchema = z.object({
  classId: z.uuid(),
  meeting: meetingSchema,
  title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
  description: z.string().trim().max(2000).optional(),
  url: z
    .string()
    .trim()
    .pipe(z.url({ protocol: /^https?$/, error: "Masukkan URL yang diawali http:// atau https://" })),
  kind: z.enum(["video", "link"]),
});
export type LinkMaterialInput = z.infer<typeof linkMaterialSchema>;

export const weightsSchema = z
  .object({
    classId: z.uuid(),
    assignment: z.coerce.number().min(0).max(100),
    mid: z.coerce.number().min(0).max(100),
    final: z.coerce.number().min(0).max(100),
    attendance: z.coerce.number().min(0).max(100),
  })
  .refine((w) => Math.round((w.assignment + w.mid + w.final + w.attendance) * 100) === 10_000, {
    error: "Total bobot harus 100%",
    path: ["attendance"],
  });
export type WeightsInput = z.infer<typeof weightsSchema>;

export const announcementSchema = z.object({
  classId: z.uuid(),
  title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
  body: z.string().trim().min(1, { error: "Isi pengumuman wajib diisi" }).max(10_000),
  pinned: z.boolean(),
});
export type AnnouncementInput = z.infer<typeof announcementSchema>;

import { z } from "zod";

export const threadSchema = z.object({
  classId: z.uuid(),
  title: z
    .string()
    .trim()
    .min(3, { error: "Judul minimal 3 karakter" })
    .max(200, { error: "Judul maksimal 200 karakter" }),
  body: z
    .string()
    .trim()
    .min(1, { error: "Isi diskusi wajib diisi" })
    .max(5000, { error: "Isi maksimal 5.000 karakter" }),
  meetingNumber: z.coerce.number().int().min(1).max(16).nullable().optional(),
});

export const replySchema = z.object({
  threadId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, { error: "Balasan tidak boleh kosong" })
    .max(5000, { error: "Balasan maksimal 5.000 karakter" }),
});

export type ForumFilter = "semua" | "belum-terjawab" | "terjawab";

export const forumFilters: { value: ForumFilter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "belum-terjawab", label: "Belum terjawab" },
  { value: "terjawab", label: "Terjawab" },
];

export function parseForumFilter(v: unknown): ForumFilter {
  return v === "belum-terjawab" || v === "terjawab" ? v : "semua";
}

/** Disematkan dulu, lalu aktivitas terbaru. */
export function sortThreads<T extends { isPinned: boolean; lastActivityAt: string }>(list: T[]): T[] {
  return [...list].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt.localeCompare(a.lastActivityAt),
  );
}

export function filterThreads<T extends { hasAnswer: boolean }>(list: T[], f: ForumFilter): T[] {
  if (f === "terjawab") return list.filter((t) => t.hasAnswer);
  if (f === "belum-terjawab") return list.filter((t) => !t.hasAnswer);
  return list;
}

/** Path forum sesuai peran — sama dengan fungsi SQL forum_link. */
export function forumBase(role: "mahasiswa" | "dosen", classId: string): string {
  return role === "dosen" ? `/dosen/kelas/${classId}/forum` : `/mahasiswa/perkuliahan/${classId}/forum`;
}

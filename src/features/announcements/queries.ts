import "server-only";

import { createClient } from "@/lib/supabase/server";

export type AnnouncementScope = "semua" | "kampus" | "kelas";

export const ANNOUNCEMENT_LIMIT = 50;

/**
 * Pengumuman yang boleh dilihat user. Audiens & keanggotaan kelas ditegakkan RLS (`read_audience`):
 * kampus (audience all/peran saya) + kelas yang saya ikuti/ampu.
 */
export async function getAnnouncements(scope: AnnouncementScope, viewerId: string) {
  const supabase = await createClient();
  const nowMs = Date.now();
  let q = supabase
    .from("announcements")
    .select(
      "id, title, body, is_pinned, published_at, audience, class_id, author_id, author:profiles!author_id(full_name), course_classes(class_name, courses(code, name)), announcement_reads(read_at)",
    )
    .lte("published_at", new Date(nowMs).toISOString())
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(ANNOUNCEMENT_LIMIT);
  if (scope === "kampus") q = q.is("class_id", null);
  if (scope === "kelas") q = q.not("class_id", "is", null);
  const { data, error } = await q;
  if (error) throw error;
  return data.map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    pinned: a.is_pinned,
    publishedAt: a.published_at,
    audience: a.audience,
    author: a.author?.full_name ?? null,
    source: a.course_classes
      ? `${a.course_classes.courses?.name ?? ""} · Kelas ${a.course_classes.class_name}`
      : "Kampus",
    courseCode: a.course_classes?.courses?.code ?? null,
    isCampus: a.class_id === null,
    /** Belum pernah dibuka di halaman Pengumuman (RLS hanya mengembalikan catatan baca milik saya); tulisan sendiri tidak dihitung. */
    isNew: a.announcement_reads.length === 0 && a.author_id !== viewerId,
  }));
}

export type AnnouncementItem = Awaited<ReturnType<typeof getAnnouncements>>[number];

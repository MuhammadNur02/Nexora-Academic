import "server-only";

import { createClient } from "@/lib/supabase/server";

import { sortThreads } from "./rules";

export type ForumMember = { id: string; name: string; role: string; avatarUrl: string | null };

export type ThreadItem = {
  id: string;
  title: string;
  body: string;
  meetingNumber: number | null;
  isPinned: boolean;
  replyCount: number;
  hasAnswer: boolean;
  lastActivityAt: string;
  createdAt: string;
  author: ForumMember;
};

export type PostItem = {
  id: string;
  body: string;
  isAnswer: boolean;
  createdAt: string;
  author: ForumMember;
};

const unknownMember = (id: string): ForumMember => ({
  id,
  name: "Anggota kelas",
  role: "mahasiswa",
  avatarUrl: null,
});

/** Nama anggota kelas (RPC: hanya anggota/dosen/admin). Kosong = bukan anggota. */
async function members(supabase: Awaited<ReturnType<typeof createClient>>, classId: string) {
  const { data, error } = await supabase.rpc("class_member_names", { p_class_id: classId });
  if (error) throw error;
  return new Map(
    data.map((m) => [
      m.id,
      { id: m.id, name: m.full_name, role: m.role, avatarUrl: m.avatar_url || null } satisfies ForumMember,
    ]),
  );
}

/** Info kelas + daftar topik. null bila pengguna bukan anggota kelas. */
export async function getForum(classId: string) {
  const supabase = await createClient();
  const names = await members(supabase, classId);
  if (names.size === 0) return null;

  const [cls, threads] = await Promise.all([
    supabase
      .from("course_classes")
      .select("id, class_name, courses(code, name)")
      .eq("id", classId)
      .maybeSingle(),
    supabase
      .from("forum_threads")
      .select(
        "id, author_id, title, body, meeting_number, is_pinned, reply_count, has_answer, last_activity_at, created_at",
      )
      .eq("class_id", classId)
      .limit(200),
  ]);
  if (cls.error) throw cls.error;
  if (threads.error) throw threads.error;
  if (!cls.data) return null;

  const items: ThreadItem[] = threads.data.map((t) => ({
    id: t.id,
    title: t.title,
    body: t.body,
    meetingNumber: t.meeting_number,
    isPinned: t.is_pinned,
    replyCount: t.reply_count,
    hasAnswer: t.has_answer,
    lastActivityAt: t.last_activity_at,
    createdAt: t.created_at,
    author: names.get(t.author_id) ?? unknownMember(t.author_id),
  }));

  return {
    classInfo: {
      id: cls.data.id,
      className: cls.data.class_name,
      courseCode: cls.data.courses?.code ?? "",
      courseName: cls.data.courses?.name ?? "",
    },
    threads: sortThreads(items),
  };
}

/** Satu topik + balasan berurutan. null bila tidak ada / bukan anggota. */
export async function getThread(classId: string, threadId: string) {
  const supabase = await createClient();
  const names = await members(supabase, classId);
  if (names.size === 0) return null;

  const { data: t, error } = await supabase
    .from("forum_threads")
    .select(
      "id, author_id, title, body, meeting_number, is_pinned, reply_count, has_answer, last_activity_at, created_at, forum_posts(id, author_id, body, is_answer, created_at)",
    )
    .eq("id", threadId)
    .eq("class_id", classId)
    .maybeSingle();
  if (error) throw error;
  if (!t) return null;

  const thread: ThreadItem = {
    id: t.id,
    title: t.title,
    body: t.body,
    meetingNumber: t.meeting_number,
    isPinned: t.is_pinned,
    replyCount: t.reply_count,
    hasAnswer: t.has_answer,
    lastActivityAt: t.last_activity_at,
    createdAt: t.created_at,
    author: names.get(t.author_id) ?? unknownMember(t.author_id),
  };
  const posts: PostItem[] = [...t.forum_posts]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((p) => ({
      id: p.id,
      body: p.body,
      isAnswer: p.is_answer,
      createdAt: p.created_at,
      author: names.get(p.author_id) ?? unknownMember(p.author_id),
    }));
  return { thread, posts };
}

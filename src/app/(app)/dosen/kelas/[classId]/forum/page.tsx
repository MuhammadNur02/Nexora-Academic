import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ForumThreadList } from "@/features/forum";
import { getForum } from "@/features/forum/queries";
import { forumBase, parseForumFilter } from "@/features/forum/rules";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Forum Kelas" };

export default async function TeachingForumPage({
  params,
  searchParams,
}: PageProps<"/dosen/kelas/[classId]/forum">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const forum = await getForum(c.id);
  if (!forum) notFound();
  const { status } = await searchParams;
  return (
    <ForumThreadList
      classId={c.id}
      basePath={forumBase("dosen", c.id)}
      threads={forum.threads}
      filter={parseForumFilter(status)}
    />
  );
}

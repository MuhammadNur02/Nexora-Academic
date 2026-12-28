import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ThreadView } from "@/features/forum";
import { getThread } from "@/features/forum/queries";
import { forumBase } from "@/features/forum/rules";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Diskusi Kelas" };

export default async function TeachingThreadPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/forum/[threadId]">) {
  const { classId, threadId } = await params;
  if (!z.uuid().safeParse(threadId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const data = await getThread(c.id, threadId);
  if (!data) notFound();
  return (
    <ThreadView
      thread={data.thread}
      posts={data.posts}
      viewer={{ id: profile.id, isLecturer: true }}
      basePath={forumBase("dosen", c.id)}
    />
  );
}

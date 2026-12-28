import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ThreadView } from "@/features/forum";
import { getThread } from "@/features/forum/queries";
import { forumBase } from "@/features/forum/rules";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Diskusi" };

export default async function StudentThreadPage({
  params,
}: PageProps<"/mahasiswa/perkuliahan/[classId]/forum/[threadId]">) {
  const { classId, threadId } = await params;
  if (!z.uuid().safeParse(classId).success || !z.uuid().safeParse(threadId).success) notFound();
  const profile = await requireRole("mahasiswa");
  const data = await getThread(classId, threadId);
  if (!data) notFound();
  return (
    <ThreadView
      thread={data.thread}
      posts={data.posts}
      viewer={{ id: profile.id, isLecturer: false }}
      basePath={forumBase("mahasiswa", classId)}
      titleAs="h1"
    />
  );
}

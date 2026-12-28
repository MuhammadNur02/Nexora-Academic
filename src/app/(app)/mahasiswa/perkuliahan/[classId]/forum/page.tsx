import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ForumThreadList } from "@/features/forum";
import { getForum } from "@/features/forum/queries";
import { forumBase, parseForumFilter } from "@/features/forum/rules";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Forum Diskusi" };

export default async function StudentForumPage({
  params,
  searchParams,
}: PageProps<"/mahasiswa/perkuliahan/[classId]/forum">) {
  const { classId } = await params;
  if (!z.uuid().safeParse(classId).success) notFound();
  await requireRole("mahasiswa");
  const forum = await getForum(classId);
  if (!forum) notFound();
  const { status } = await searchParams;
  const { classInfo: c } = forum;

  return (
    <div className="space-y-6">
      <Link
        href={`/mahasiswa/perkuliahan/${c.id}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Kembali ke kelas
      </Link>
      <header className="space-y-1">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">
          {c.courseCode} · Kelas {c.className}
        </p>
        <h1 className="text-3xl font-medium">Forum diskusi</h1>
        <p className="text-[15px] text-muted-foreground">{c.courseName}</p>
      </header>
      <ForumThreadList
        classId={c.id}
        basePath={forumBase("mahasiswa", c.id)}
        threads={forum.threads}
        filter={parseForumFilter(status)}
      />
    </div>
  );
}

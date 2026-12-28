import type { Metadata } from "next";

import { LecturerQuizList } from "@/features/quizzes";
import { getClassQuizzes } from "@/features/quizzes/queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Kuis & Ujian Kelas" };

export default async function TeachingQuizzesPage({ params }: PageProps<"/dosen/kelas/[classId]/kuis">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const { items, students, nowMs } = await getClassQuizzes(c.id);
  return <LecturerQuizList classId={c.id} items={items} students={students} nowMs={nowMs} />;
}

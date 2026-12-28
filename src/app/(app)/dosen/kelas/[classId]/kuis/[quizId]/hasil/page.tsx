import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Pill } from "@/components/shared/status-badge";
import { QuizResultsView } from "@/features/quizzes";
import { getQuizEditor, getQuizResults } from "@/features/quizzes/queries";
import { quizKindLabel } from "@/features/quizzes/rules";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Hasil Kuis" };

export default async function QuizResultsPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/kuis/[quizId]/hasil">) {
  const { classId, quizId } = await params;
  if (!z.uuid().safeParse(quizId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const data = await getQuizEditor(c.id, quizId);
  if (!data) notFound();
  const { rows, essays } = await getQuizResults(c.id, quizId);
  const { quiz } = data;

  return (
    <div className="space-y-6">
      <Link
        href={`/dosen/kelas/${c.id}/kuis/${quiz.id}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Kembali ke soal
      </Link>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="brand" label={quizKindLabel[quiz.kind]} />
          <h2 className="text-xl font-semibold">{quiz.title}</h2>
        </div>
        <p className="text-[13px] text-muted-foreground">
          {formatDateTime(quiz.opensAt)} – {formatDateTime(quiz.closesAt)} · {quiz.durationMinutes} menit
        </p>
      </div>
      <QuizResultsView quizId={quiz.id} kind={quiz.kind} rows={rows} essays={essays} />
    </div>
  );
}

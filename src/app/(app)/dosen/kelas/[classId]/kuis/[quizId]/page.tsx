import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { SectionCard } from "@/components/shared/section-card";
import { QuestionEditor, QuizManageBar, QuizSettingsForm } from "@/features/quizzes";
import { getQuizEditor } from "@/features/quizzes/queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Kelola Kuis" };

export default async function QuizEditorPage({ params }: PageProps<"/dosen/kelas/[classId]/kuis/[quizId]">) {
  const { classId, quizId } = await params;
  if (!z.uuid().safeParse(quizId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const data = await getQuizEditor(c.id, quizId);
  if (!data) notFound();
  const { quiz, questions, attemptCount } = data;
  const locked = attemptCount > 0;

  return (
    <div className="space-y-6">
      <Link
        href={`/dosen/kelas/${c.id}/kuis`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua kuis
      </Link>
      <QuizManageBar
        classId={c.id}
        quizId={quiz.id}
        isPublished={quiz.isPublished}
        questionCount={questions.length}
        attemptCount={attemptCount}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start">
        <QuestionEditor quizId={quiz.id} questions={questions} locked={locked} />
        <SectionCard
          title="Pengaturan"
          description={
            locked ? "Sebagian pengaturan terkunci karena kuis sudah dikerjakan." : "Waktu dalam WIB."
          }
        >
          <QuizSettingsForm
            classId={c.id}
            locked={locked}
            initial={{ ...quiz, description: quiz.description ?? "" }}
          />
        </SectionCard>
      </div>
    </div>
  );
}

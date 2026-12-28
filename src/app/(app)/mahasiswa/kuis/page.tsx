import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { StudentQuizList } from "@/features/quizzes";
import { getStudentQuizzes } from "@/features/quizzes/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Kuis & Ujian" };

export default async function KuisPage() {
  await requireRole("mahasiswa");
  const { period, items } = await getStudentQuizzes();

  return (
    <div className="space-y-8">
      <PageHeader
        image="ruang-kelas"
        eyebrow={period?.name}
        title="Kuis & Ujian"
        description="Kuis, UTS, dan UAS online dari kelas yang Anda ikuti semester ini."
      />
      <StudentQuizList items={items} />
    </div>
  );
}

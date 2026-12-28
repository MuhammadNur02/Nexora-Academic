import type { Metadata } from "next";

import { SectionCard } from "@/components/shared/section-card";
import { QuizSettingsForm } from "@/features/quizzes";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Buat Kuis" };

export default async function NewQuizPage({ params }: PageProps<"/dosen/kelas/[classId]/kuis/baru">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  return (
    <SectionCard
      title="Kuis / ujian baru"
      description="Simpan pengaturan dulu, lalu tambahkan soal. Waktu dalam WIB."
    >
      <QuizSettingsForm classId={c.id} />
    </SectionCard>
  );
}

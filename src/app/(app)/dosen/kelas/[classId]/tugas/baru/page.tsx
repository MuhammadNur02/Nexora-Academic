import type { Metadata } from "next";

import { SectionCard } from "@/components/shared/section-card";
import { AssignmentForm } from "@/features/teaching";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Buat Tugas" };

export default async function NewAssignmentPage({ params }: PageProps<"/dosen/kelas/[classId]/tugas/baru">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  return (
    <SectionCard title="Tugas baru" description="Instruksi mendukung Markdown. Tenggat dalam WIB.">
      <AssignmentForm classId={c.id} />
    </SectionCard>
  );
}

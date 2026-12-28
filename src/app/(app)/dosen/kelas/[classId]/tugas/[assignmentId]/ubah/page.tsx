import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { SectionCard } from "@/components/shared/section-card";
import { AssignmentForm } from "@/features/teaching";
import { getLecturerAssignment } from "@/features/teaching/assignment-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Ubah Tugas" };

export default async function EditAssignmentPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/tugas/[assignmentId]/ubah">) {
  const { classId, assignmentId } = await params;
  if (!z.uuid().safeParse(assignmentId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const a = await getLecturerAssignment(assignmentId, c.id);
  return (
    <SectionCard title="Ubah tugas" description={a.title}>
      <AssignmentForm
        classId={c.id}
        initial={{ ...a, max_score: Number(a.max_score), weight: Number(a.weight) }}
      />
    </SectionCard>
  );
}

import type { Metadata } from "next";

import { Gradebook } from "@/features/teaching";
import { getGradebook } from "@/features/teaching/grade-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Gradebook" };

export default async function GradebookPage({ params }: PageProps<"/dosen/kelas/[classId]/nilai">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const rows = await getGradebook(c.id);
  return (
    <Gradebook
      classId={c.id}
      rows={rows}
      fileName={`nilai-${c.courses?.code ?? "kelas"}-${c.class_name}`}
      weights={{
        assignment: Number(c.weight_assignment),
        mid: Number(c.weight_mid),
        final: Number(c.weight_final),
        attendance: Number(c.weight_attendance),
      }}
    />
  );
}

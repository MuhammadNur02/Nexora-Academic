import type { Metadata } from "next";

import { RosterTable } from "@/features/teaching";
import { getClassRoster, getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Peserta Kelas" };

export default async function TeachingRosterPage({ params }: PageProps<"/dosen/kelas/[classId]/peserta">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const roster = await getClassRoster(c.id);
  return (
    <RosterTable
      students={roster.students}
      held={roster.held}
      fileName={`peserta-${c.courses?.code ?? "kelas"}-${c.class_name}`}
    />
  );
}

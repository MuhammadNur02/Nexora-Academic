import type { Metadata } from "next";

import { LecturerAssignmentList } from "@/features/teaching";
import { getClassAssignments } from "@/features/teaching/assignment-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Tugas Kelas" };

export default async function TeachingAssignmentsPage({ params }: PageProps<"/dosen/kelas/[classId]/tugas">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const items = await getClassAssignments(c.id);
  return <LecturerAssignmentList classId={c.id} items={items} />;
}

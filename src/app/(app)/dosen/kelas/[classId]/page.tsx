import type { Metadata } from "next";

import { MaterialManager } from "@/features/teaching";
import { getClassMaterials, getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";
import { parseSyllabus } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Materi Kelas" };

export default async function TeachingMaterialsPage({ params }: PageProps<"/dosen/kelas/[classId]">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const materials = await getClassMaterials(c.id);
  return (
    <MaterialManager classId={c.id} materials={materials} syllabus={parseSyllabus(c.courses?.syllabus)} />
  );
}

import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ClassList } from "@/features/courses";
import { getStudentClasses } from "@/features/courses/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Perkuliahan" };

export default async function PerkuliahanPage() {
  const profile = await requireRole("mahasiswa");
  const { period, classes, nextId } = await getStudentClasses(profile);
  return (
    <div className="space-y-8">
      <PageHeader
        image="ruang-kelas"
        eyebrow={period?.name}
        title="Perkuliahan"
        description="Kelas yang Anda ikuti semester ini beserta materi tiap pertemuan."
      />
      <ClassList classes={classes} nextId={nextId} />
    </div>
  );
}

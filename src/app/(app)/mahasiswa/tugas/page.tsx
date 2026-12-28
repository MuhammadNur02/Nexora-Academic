import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { AssignmentList } from "@/features/assignments";
import { getStudentAssignments } from "@/features/assignments/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Tugas" };

export default async function TugasPage() {
  const profile = await requireRole("mahasiswa");
  const { period, items, nowMs } = await getStudentAssignments(profile);

  return (
    <div className="space-y-8">
      <PageHeader
        image="mahasiswa-diskusi"
        eyebrow={period?.name}
        title="Tugas"
        description="Semua tugas dari kelas yang Anda ikuti semester ini, diurutkan dari tenggat terdekat."
      />
      <AssignmentList items={items} nowMs={nowMs} />
    </div>
  );
}

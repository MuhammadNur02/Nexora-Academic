import type { Metadata } from "next";
import { z } from "zod";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { AdminPageHeader, CourseManager } from "@/features/admin";
import { getCourses, getProgramOptions } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Mata Kuliah" };

export default async function AdminCoursesPage({ searchParams }: PageProps<"/admin/mata-kuliah">) {
  await requireRole("admin");
  const raw = (await searchParams).prodi;
  const programs = await getProgramOptions();
  const parsed = z.uuid().safeParse(Array.isArray(raw) ? raw[0] : raw);
  const programId = parsed.success && programs.some((p) => p.id === parsed.data) ? parsed.data : null;
  const courses = await getCourses(programId);
  const tabs = [
    { label: "Semua", href: "/admin/mata-kuliah", active: programId === null },
    ...programs.map((p) => ({
      label: p.code,
      href: `/admin/mata-kuliah?prodi=${p.id}`,
      active: p.id === programId,
    })),
  ];
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Mata Kuliah"
        description="Kurikulum per program studi beserta silabus 16 pertemuan."
      />
      <SegmentedLinks label="Filter program studi" items={tabs} />
      <CourseManager courses={courses} programs={programs} programId={programId} />
    </div>
  );
}

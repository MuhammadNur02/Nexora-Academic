import type { Metadata } from "next";
import { z } from "zod";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { AdminPageHeader, ClassManager } from "@/features/admin";
import { getClassOfferings, getCourses, getLecturerOptions, getPeriods } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Penawaran Kelas" };

export default async function AdminClassesPage({ searchParams }: PageProps<"/admin/kelas">) {
  await requireRole("admin");
  const raw = (await searchParams).periode;
  const periods = await getPeriods();
  const parsed = z.uuid().safeParse(Array.isArray(raw) ? raw[0] : raw);
  const period =
    (parsed.success ? periods.find((p) => p.id === parsed.data) : undefined) ??
    periods.find((p) => p.is_active) ??
    periods[0];
  if (!period) {
    return <AdminPageHeader title="Penawaran Kelas" description="Buat periode akademik terlebih dahulu." />;
  }
  const [classes, courses, lecturers] = await Promise.all([
    getClassOfferings(period.id),
    getCourses(null),
    getLecturerOptions(),
  ]);
  const tabs = periods.slice(0, 6).map((p) => ({
    label: `${p.code}${p.is_active ? " · aktif" : ""}`,
    href: `/admin/kelas?periode=${p.id}`,
    active: p.id === period.id,
  }));
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Penawaran Kelas" description={`${period.name} — ${classes.length} kelas.`} />
      <SegmentedLinks label="Periode" items={tabs} />
      <ClassManager
        key={period.id}
        periodId={period.id}
        classes={classes}
        courses={courses}
        lecturers={lecturers}
      />
    </div>
  );
}

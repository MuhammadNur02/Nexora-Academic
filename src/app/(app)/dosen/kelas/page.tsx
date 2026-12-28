import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { TeachingClassList } from "@/features/teaching";
import { getLecturerClasses } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Kelas Saya" };

export default async function DosenKelasPage() {
  const profile = await requireRole("dosen");
  const { period, classes } = await getLecturerClasses(profile);
  return (
    <div className="space-y-6">
      <PageHeader
        image="ruang-kelas"
        eyebrow={period?.name}
        title="Kelas Saya"
        description="Kelola materi, pengumuman, tugas, nilai, dan absensi setiap kelas yang Anda ampu."
      />
      <TeachingClassList classes={classes} />
    </div>
  );
}

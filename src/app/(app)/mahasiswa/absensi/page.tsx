import { RiIdCardLine, RiQrScan2Line } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getExamMinAttendance } from "@/features/academic-rules/queries";
import { AttendanceRecap } from "@/features/attendance";
import { getStudentAttendance } from "@/features/attendance/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Absensi" };

export default async function AbsensiPage() {
  const profile = await requireRole("mahasiswa");
  const [data, minPercent] = await Promise.all([getStudentAttendance(profile), getExamMinAttendance()]);

  return (
    <div className="space-y-8">
      <PageHeader
        image="login-lobi"
        eyebrow={data.period?.name}
        title="Absensi"
        description={`Rekap kehadiran per mata kuliah. Minimal ${minPercent}% kehadiran untuk mengikuti UAS.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/mahasiswa/absensi/kartu-ujian">
                <RiIdCardLine aria-hidden />
                Kartu ujian
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/mahasiswa/absensi/check-in">
                <RiQrScan2Line aria-hidden />
                Check-in
              </Link>
            </Button>
          </div>
        }
      />
      <AttendanceRecap classes={data.classes} openSessions={data.openSessions} minPercent={minPercent} />
    </div>
  );
}

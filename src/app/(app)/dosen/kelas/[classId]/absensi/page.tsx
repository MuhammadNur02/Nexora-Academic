import type { Metadata } from "next";

import { AttendanceOverview } from "@/features/teaching";
import { getClassAttendanceOverview } from "@/features/teaching/attendance-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";
import { parseSyllabus } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Absensi Kelas" };

export default async function TeachingAttendancePage({
  params,
}: PageProps<"/dosen/kelas/[classId]/absensi">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const data = await getClassAttendanceOverview(c.id);
  return (
    <AttendanceOverview
      classId={c.id}
      data={data}
      syllabus={parseSyllabus(c.courses?.syllabus)}
      nowMs={data.nowMs}
      schedule={{ day: c.day, startTime: c.start_time, endTime: c.end_time }}
      fileName={`absensi-${c.courses?.code ?? "kelas"}-${c.class_name}`}
    />
  );
}

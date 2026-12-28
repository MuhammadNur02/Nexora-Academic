import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { SessionControl } from "@/features/teaching";
import { getAttendanceSession } from "@/features/teaching/attendance-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Sesi Absensi" };

export default async function AttendanceSessionPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/absensi/[sessionId]">) {
  const { classId, sessionId } = await params;
  if (!z.uuid().safeParse(sessionId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const detail = await getAttendanceSession(sessionId, c.id);
  return (
    <div className="space-y-4">
      <Link
        href={`/dosen/kelas/${c.id}/absensi`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua pertemuan
      </Link>
      <SessionControl detail={detail} nowMs={detail.nowMs} />
    </div>
  );
}

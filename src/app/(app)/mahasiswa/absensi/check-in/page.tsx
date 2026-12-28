import {
  RiArrowLeftLine,
  RiCheckboxCircleLine,
  RiMapPinLine,
  RiTimeLine,
  RiTimerLine,
  RiUserLine,
} from "@remixicon/react";
import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { CheckInPanel } from "@/features/attendance";
import { getStudentAttendance } from "@/features/attendance/queries";
import { requireRole } from "@/lib/auth";
import { courseToneMap } from "@/lib/course-colors";
import { formatClock, formatDateTime, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Check-in Absensi" };

const STATUS = {
  hadir: { label: "Hadir", tone: "bg-success-soft text-success" },
  izin: { label: "Izin", tone: "bg-info-soft text-info" },
  sakit: { label: "Sakit", tone: "bg-course-4/12 text-course-4" },
  alpha: { label: "Alpa", tone: "bg-danger-soft text-destructive" },
} as const;

export default async function CheckInPage() {
  const profile = await requireRole("mahasiswa");
  const { classes, openSessions, recent } = await getStudentAttendance(profile);
  const live = openSessions.find((s) => !s.checkedIn);
  const toneOf = courseToneMap(classes.map((c) => c.courseCode));

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Link
        href="/mahasiswa/absensi"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Rekap absensi
      </Link>

      {live && (
        <section
          aria-label="Sesi absensi yang dibuka"
          className="relative overflow-hidden rounded-2xl border border-border bg-card py-3.5 pr-4 pl-5 shadow-card"
        >
          <span
            aria-hidden
            className={cn("absolute inset-y-0 left-0 w-1", toneOf(live.info?.courseCode).dot)}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-success uppercase">
              <span aria-hidden className="size-[7px] animate-pulse rounded-full bg-success" />
              Sesi dibuka · Pertemuan {live.meeting}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-[3px] text-[11px] font-bold text-brand tabular-nums">
              <RiTimerLine size={12} aria-hidden />
              s.d. {formatTime(live.expiresAt)}
            </span>
          </div>
          <p className="mt-2 text-[16px] font-bold">{live.info?.courseName ?? live.classLabel}</p>
          {live.info && (
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-foreground/75">
              <li className="inline-flex items-center gap-1">
                <RiTimeLine size={12} className="text-muted-foreground" aria-hidden />
                {formatClock(live.info.startTime)}–{formatClock(live.info.endTime)}
              </li>
              <li className="inline-flex items-center gap-1">
                <RiMapPinLine size={12} className="text-muted-foreground" aria-hidden />
                {live.info.room}
              </li>
              {live.info.lecturer && (
                <li className="inline-flex items-center gap-1">
                  <RiUserLine size={12} className="text-muted-foreground" aria-hidden />
                  {live.info.lecturer}
                </li>
              )}
            </ul>
          )}
        </section>
      )}

      <div className="rounded-3xl border border-border bg-card p-6 shadow-card md:p-8">
        <div className="mb-5 space-y-1">
          <h1 className="font-display text-[28px] font-medium">Check-in</h1>
          <p className="text-[15px] text-muted-foreground">Masukkan kode atau pindai QR dari dosen.</p>
        </div>
        {/* useSearchParams (?token= dari QR) → wajib di dalam Suspense */}
        <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
          <CheckInPanel />
        </Suspense>
      </div>

      {recent.length > 0 && (
        <section
          aria-labelledby="riwayat"
          className="rounded-2xl border border-border bg-card px-4 pt-4 pb-2 shadow-card"
        >
          <div className="flex items-center justify-between pb-1.5">
            <h2 id="riwayat" className="font-display text-[16px] font-semibold">
              Check-in Terakhir
            </h2>
            <Link href="/mahasiswa/absensi" className="text-[12px] font-semibold hover:underline">
              Lihat rekap
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {recent.map((r) => {
              const tone = toneOf(r.courseCode);
              const st = STATUS[r.status];
              return (
                <li key={r.key} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      "flex size-[34px] shrink-0 items-center justify-center rounded-lg",
                      tone.soft,
                    )}
                  >
                    <RiCheckboxCircleLine size={16} className={tone.text} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{r.courseName}</p>
                    <p className="text-[12px] text-muted-foreground">
                      Pertemuan {r.meeting} · {formatDateTime(r.checkedInAt)}
                    </p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-[3px] text-[11px] font-bold", st.tone)}>
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

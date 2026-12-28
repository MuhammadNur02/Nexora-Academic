import {
  RiArrowLeftLine,
  RiCalendarCheckLine,
  RiGroupLine,
  RiMapPinLine,
  RiPieChartLine,
  RiTimeLine,
} from "@remixicon/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ClassTabs } from "@/features/teaching";
import { getTeachingClass, getTeachingClassStats, MEETINGS } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";
import { formatClock } from "@/lib/format";
import { dayLabel } from "@/lib/schedule";

/** Kerangka detail kelas dosen: guard kepemilikan + kartu header (ringkasan) + tab (FR-KLS). */
export default async function TeachingClassLayout({
  children,
  params,
}: LayoutProps<"/dosen/kelas/[classId]">) {
  const { classId } = await params;
  if (!z.uuid().safeParse(classId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const stats = await getTeachingClassStats(c.id);

  const STATS = [
    { icon: RiGroupLine, value: String(stats.students), label: "Mahasiswa" },
    { icon: RiCalendarCheckLine, value: `${stats.sessions}/${MEETINGS}`, label: "Pertemuan" },
    {
      icon: RiPieChartLine,
      value: stats.avgPresence === null ? "–" : `${stats.avgPresence}%`,
      label: "Rata-rata hadir",
    },
  ];

  return (
    <div className="space-y-5">
      <Link
        href="/dosen/kelas"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Kelas saya
      </Link>
      <div className="rounded-3xl border border-border bg-card px-5 pt-6 shadow-card md:px-6">
        <header className="flex flex-col gap-5 pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-[13px] font-semibold text-muted-foreground">
              {c.courses?.code} · {c.courses?.credits} SKS · Kelas {c.class_name} · {c.academic_periods?.name}
            </p>
            <h1 className="font-display text-[30px] leading-tight font-semibold md:text-[36px]">
              {c.courses?.name}
            </h1>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <RiTimeLine size={16} aria-hidden />
                {dayLabel[c.day]}, {formatClock(c.start_time)}–{formatClock(c.end_time)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RiMapPinLine size={16} aria-hidden />
                {c.room}
              </span>
            </p>
          </div>
          <dl className="flex flex-wrap gap-2.5">
            {STATS.map(({ icon: Icon, value, label }) => (
              <div
                key={label}
                className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5"
              >
                <Icon size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                <div className="flex flex-col-reverse">
                  <dt className="text-[11px] text-muted-foreground">{label}</dt>
                  <dd className="text-[15px] leading-tight font-bold tabular-nums">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </header>
        <div className="border-t border-border">
          <ClassTabs classId={c.id} />
        </div>
      </div>
      {children}
    </div>
  );
}

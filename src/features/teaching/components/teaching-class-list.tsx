import { RiGroupLine, RiMapPinLine, RiPresentationLine, RiTimeLine } from "@remixicon/react";
import Link from "next/link";

import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { CourseCover } from "@/components/shared/course-cover";
import { EmptyState } from "@/components/shared/empty-state";
import type { Tables } from "@/types/database.types";
import { courseToneMap } from "@/lib/course-colors";
import { formatClock } from "@/lib/format";
import { dayLabel, type DayOfWeek } from "@/lib/schedule";

import { MEETINGS } from "../queries";

type Item = {
  id: string;
  className: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  capacity: number;
  students: number;
  sessions: number;
  course: Pick<Tables<"courses">, "code" | "name" | "credits"> | null;
};

export function TeachingClassList({ classes }: { classes: Item[] }) {
  if (classes.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState
          icon={RiPresentationLine}
          title="Belum ada kelas yang Anda ampu"
          description="Penawaran kelas diatur oleh BAAK setiap periode."
        />
      </div>
    );
  }
  const toneOf = courseToneMap(classes.flatMap((c) => (c.course ? [c.course.code] : [])));
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {classes.map((c) => (
        <li key={c.id}>
          <Link
            href={`/dosen/kelas/${c.id}`}
            className="block h-full rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-ring/20"
          >
            <SpotlightCard className="flex h-full flex-col rounded-3xl">
              <CourseCover
                code={c.course?.code ?? "—"}
                meta={`${c.course?.credits ?? 0} SKS · Kelas ${c.className}`}
                accentClassName={toneOf(c.course?.code).dot}
              />
              <div className="flex flex-1 flex-col gap-4 p-6 pt-5">
                <p className="text-lg leading-snug font-semibold">{c.course?.name}</p>
                <ul className="space-y-1.5 text-[13px] text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <RiTimeLine size={16} aria-hidden className="shrink-0" />
                    {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
                  </li>
                  <li className="flex items-center gap-2">
                    <RiMapPinLine size={16} aria-hidden className="shrink-0" />
                    {c.room}
                  </li>
                  <li className="flex items-center gap-2">
                    <RiGroupLine size={16} aria-hidden className="shrink-0" />
                    {c.students} / {c.capacity} mahasiswa
                  </li>
                </ul>
                <div className="mt-auto space-y-1.5">
                  <div className="flex justify-between text-[12px] text-muted-foreground">
                    <span>Pertemuan terlaksana</span>
                    <span className="font-semibold text-foreground tabular">
                      {c.sessions}/{MEETINGS}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${c.sessions} dari ${MEETINGS} pertemuan`}
                    aria-valuemin={0}
                    aria-valuemax={MEETINGS}
                    aria-valuenow={c.sessions}
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round((c.sessions / MEETINGS) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </li>
      ))}
    </ul>
  );
}

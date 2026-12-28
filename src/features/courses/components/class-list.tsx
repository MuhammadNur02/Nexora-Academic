"use client";

import { RiBookOpenLine, RiMapPinLine, RiUser3Line } from "@remixicon/react";
import { cn } from "cn";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ProgressRing } from "@/components/shared/progress-ring";
import type { HeaderImage } from "@/components/shared/page-header";
import { courseToneMap } from "@/lib/course-colors";
import { formatClock } from "@/lib/format";
import { DAYS, dayLabel, type DayOfWeek } from "@/lib/schedule";

import { MEETINGS } from "../constants";

type ClassItem = {
  id: string;
  className: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  lecturer: string | null;
  courseCode: string;
  courseName: string;
  credits: number;
  held: number;
};

/** Foto kampus untuk blok hari (dekoratif), bergilir per urutan mata kuliah. */
const COVERS: readonly HeaderImage[] = [
  "ruang-kelas",
  "perpustakaan",
  "mahasiswa-diskusi",
  "hero-siang",
  "login-lobi",
  "kampus-malam",
];

const SHORT: Record<DayOfWeek, string> = {
  senin: "Sen",
  selasa: "Sel",
  rabu: "Rab",
  kamis: "Kam",
  jumat: "Jum",
  sabtu: "Sab",
};

/** FR-MAT-01: kartu kelas aktif (blok hari & jam, progres pertemuan x/16), filter per hari. */
export function ClassList({ classes, nextId }: { classes: ClassItem[]; nextId: string | null }) {
  const [day, setDay] = useState<DayOfWeek | "all">("all");

  if (classes.length === 0) {
    return (
      <EmptyState
        icon={RiBookOpenLine}
        title="Belum ada kelas aktif"
        description="Kelas muncul setelah KRS semester ini disetujui dosen wali."
      />
    );
  }

  const toneOf = courseToneMap(classes.map((c) => c.courseCode));
  const days = DAYS.filter((d) => classes.some((c) => c.day === d));
  const visible = day === "all" ? classes : classes.filter((c) => c.day === day);
  const totalCredits = classes.reduce((n, c) => n + c.credits, 0);
  const donePct = Math.round(
    (classes.reduce((n, c) => n + Math.min(c.held, MEETINGS), 0) / (classes.length * MEETINGS)) * 100,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="radiogroup"
          aria-label="Filter hari"
          className="flex w-fit max-w-full flex-wrap gap-1 rounded-full border border-border bg-card p-1"
        >
          {(["all", ...days] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={day === d}
              aria-label={d === "all" ? "Semua hari" : dayLabel[d]}
              onClick={() => setDay(d)}
              className={cn(
                "h-[30px] rounded-full px-3.5 text-[13px] transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                day === d
                  ? "bg-inverse font-semibold text-inverse-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              {d === "all" ? "Semua" : SHORT[d]}
            </button>
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <Stat value={String(classes.length)} label="mata kuliah" />
          <span aria-hidden className="h-4 w-px bg-border-strong" />
          <Stat value={String(totalCredits)} label="SKS" />
          <span aria-hidden className="h-4 w-px bg-border-strong" />
          <Stat value={`${donePct}%`} label="pertemuan selesai" />
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={RiBookOpenLine} title="Tidak ada kelas pada hari ini" />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {visible.map((c) => {
            const index = classes.indexOf(c);
            const tone = toneOf(c.courseCode);
            const isNext = c.id === nextId;
            return (
              <li key={c.id}>
                <Link
                  href={`/mahasiswa/perkuliahan/${c.id}`}
                  className="group flex h-full gap-4 rounded-3xl border border-border bg-card p-3 shadow-card transition-[box-shadow,translate] duration-200 outline-none hover:-translate-y-0.5 hover:shadow-elevated focus-visible:ring-4 focus-visible:ring-ring/20"
                >
                  <div className="relative isolate flex w-[96px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/8 bg-ink p-3.5 text-white sm:w-[108px]">
                    <Image
                      src={`/images/campus/${COVERS[index % COVERS.length] ?? "ruang-kelas"}-1280.webp`}
                      alt=""
                      fill
                      sizes="108px"
                      className="-z-20 object-cover"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 bg-linear-to-b from-ink/88 via-ink/25 to-ink/92"
                    />
                    <span className="text-[11px] font-bold tracking-[0.08em] text-gold uppercase">
                      {dayLabel[c.day]}
                    </span>
                    <span className="space-y-0.5">
                      <span className="block text-[22px] leading-none font-bold tabular sm:text-[24px]">
                        {formatClock(c.startTime)}
                      </span>
                      <span className="block text-[11px] font-medium text-white/70 tabular">
                        s.d. {formatClock(c.endTime)}
                      </span>
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 py-1.5">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 text-[12px]">
                          <span className="font-mono font-semibold">{c.courseCode}</span>
                          <span aria-hidden className="size-[3px] rounded-full bg-foreground/30" />
                          <span className="font-medium text-muted-foreground">
                            {c.credits} SKS · Kelas {c.className}
                          </span>
                        </p>
                        {isNext && (
                          <span className="inline-flex items-center gap-[5px] rounded-full border border-gold/25 bg-brand-soft px-[9px] py-[3px] text-[11px] font-semibold text-brand">
                            <span aria-hidden className="size-1.5 rounded-full bg-gold" />
                            Berikutnya
                          </span>
                        )}
                      </div>
                      <p className="text-[16px] leading-snug font-semibold group-hover:text-brand">
                        {c.courseName}
                      </p>
                    </div>
                    <ul className="space-y-1.5 text-[12px] text-muted-foreground">
                      {c.lecturer && (
                        <li className="flex items-center gap-[7px]">
                          <RiUser3Line size={14} aria-hidden className="shrink-0 text-subtle-foreground" />
                          <span className="truncate">{c.lecturer}</span>
                        </li>
                      )}
                      <li className="flex items-center gap-[7px]">
                        <RiMapPinLine size={14} aria-hidden className="shrink-0 text-subtle-foreground" />
                        <span className="truncate">{c.room}</span>
                      </li>
                      <li className="font-medium tabular sm:hidden">
                        Pertemuan {c.held}/{MEETINGS}
                      </li>
                    </ul>
                  </div>

                  <div className="hidden shrink-0 flex-col items-center justify-center gap-2 pr-2 sm:flex">
                    <ProgressRing
                      value={c.held / MEETINGS}
                      size={64}
                      stroke={6}
                      label={`Pertemuan ${c.courseName}: ${c.held} dari ${MEETINGS}`}
                      indicatorClassName={tone.stroke}
                    >
                      <span className="text-[16px] leading-none font-bold tabular">{c.held}</span>
                      <span className="text-[11px] font-medium text-muted-foreground tabular">
                        /{MEETINGS}
                      </span>
                    </ProgressRing>
                    <span className="text-[11px] font-medium text-muted-foreground">Pertemuan</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="text-[15px] font-bold text-foreground tabular">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}

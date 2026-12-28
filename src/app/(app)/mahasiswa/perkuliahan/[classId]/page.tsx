import {
  RiArrowLeftLine,
  RiArrowRightSLine,
  RiMailLine,
  RiMapPinLine,
  RiMegaphoneLine,
  RiPushpinFill,
  RiQuestionAnswerLine,
  RiTaskLine,
  RiTimerLine,
  RiTimeLine,
  RiUser3Line,
} from "@remixicon/react";
import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { Markdown } from "@/components/shared/markdown";
import { StatusBadge } from "@/components/shared/status-badge";
import { MeetingStrip } from "@/features/courses";
import { getClassDetail } from "@/features/courses/queries";
import { requireRole } from "@/lib/auth";
import { formatClock, formatDate, formatDateTime } from "@/lib/format";
import { dayLabel } from "@/lib/schedule";

export const metadata: Metadata = { title: "Detail Kelas" };

export default async function KelasPage({ params }: PageProps<"/mahasiswa/perkuliahan/[classId]">) {
  const { classId } = await params;
  if (!z.uuid().safeParse(classId).success) notFound();
  const profile = await requireRole("mahasiswa");
  const c = await getClassDetail(profile, classId);
  if (!c) notFound();

  const has = new Set(c.withMaterials);
  const done = new Set(c.held);

  return (
    <div className="space-y-6">
      <Link
        href="/mahasiswa/perkuliahan"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua kelas
      </Link>

      <header className="space-y-3">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">
          {c.courseCode} · {c.credits} SKS · Kelas {c.className}
        </p>
        <h1 className="text-[30px] font-medium md:text-[34px]">{c.courseName}</h1>
        {c.description && <p className="max-w-3xl text-[15px] text-muted-foreground">{c.description}</p>}
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-muted-foreground">
          {c.lecturer && (
            <li className="flex items-center gap-1.5">
              <RiUser3Line size={16} aria-hidden />
              {c.lecturer.full_name}
            </li>
          )}
          {c.lecturer?.email && (
            <li>
              <a href={`mailto:${c.lecturer.email}`} className="flex items-center gap-1.5 hover:text-brand">
                <RiMailLine size={16} aria-hidden />
                {c.lecturer.email}
              </a>
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <RiTimeLine size={16} aria-hidden />
            {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
          </li>
          <li className="flex items-center gap-1.5">
            <RiMapPinLine size={16} aria-hidden />
            {c.room}
          </li>
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href={`/mahasiswa/perkuliahan/${c.id}/forum`}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-[14px] font-medium shadow-card outline-none hover:text-brand focus-visible:ring-4 focus-visible:ring-ring/20"
          >
            <RiQuestionAnswerLine size={18} aria-hidden />
            Forum diskusi
          </Link>
          <Link
            href="/mahasiswa/kuis"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-[14px] font-medium shadow-card outline-none hover:text-brand focus-visible:ring-4 focus-visible:ring-ring/20"
          >
            <RiTimerLine size={18} aria-hidden />
            Kuis & ujian
          </Link>
        </div>
      </header>

      <section
        aria-labelledby="pertemuan"
        className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-card"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="pertemuan" className="text-lg font-semibold">
            Pertemuan
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {c.held.length}/16 berlangsung · titik = ada materi
          </p>
        </div>
        <MeetingStrip classId={c.id} withMaterials={c.withMaterials} held={c.held} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <section
          aria-labelledby="silabus"
          className="rounded-3xl border border-border bg-card p-6 shadow-card"
        >
          <h2 id="silabus" className="mb-4 text-lg font-semibold">
            Silabus
          </h2>
          {c.syllabus.length === 0 ? (
            <EmptyState size="compact" icon={RiTaskLine} title="Silabus belum diisi" />
          ) : (
            <ol className="divide-y divide-border">
              {c.syllabus.map((s) => (
                <li key={s.meeting}>
                  <Link
                    href={`/mahasiswa/perkuliahan/${c.id}/pertemuan/${s.meeting}`}
                    className="group flex items-center gap-4 rounded-xl px-2 py-3 outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold tabular-nums",
                        done.has(s.meeting)
                          ? "bg-brand-soft text-brand"
                          : "bg-surface-muted text-muted-foreground",
                      )}
                    >
                      {s.meeting}
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] group-hover:text-brand">{s.topic}</span>
                    {has.has(s.meeting) && <span className="text-[12px] text-muted-foreground">Materi</span>}
                    <RiArrowRightSLine size={18} aria-hidden className="shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-6">
          <section
            aria-labelledby="pengumuman"
            className="rounded-3xl border border-border bg-card p-6 shadow-card"
          >
            <h2 id="pengumuman" className="mb-4 text-lg font-semibold">
              Pengumuman kelas
            </h2>
            {c.announcements.length === 0 ? (
              <EmptyState size="compact" icon={RiMegaphoneLine} title="Belum ada pengumuman" />
            ) : (
              <ul className="space-y-4">
                {c.announcements.map((a) => (
                  <li key={a.id} className="space-y-1">
                    <p className="font-semibold">
                      {a.is_pinned && (
                        <RiPushpinFill
                          size={14}
                          aria-label="Disematkan"
                          className="mr-1.5 inline text-brand"
                        />
                      )}
                      {a.title}
                    </p>
                    <p className="text-[12px] text-muted-foreground">{formatDate(a.published_at)}</p>
                    <Markdown className="text-[14px]">{a.body}</Markdown>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="tugas-kelas"
            className="rounded-3xl border border-border bg-card p-6 shadow-card"
          >
            <h2 id="tugas-kelas" className="mb-4 text-lg font-semibold">
              Tugas kelas
            </h2>
            {c.assignments.length === 0 ? (
              <EmptyState size="compact" icon={RiTaskLine} title="Belum ada tugas" />
            ) : (
              <ul className="space-y-1">
                {c.assignments.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/mahasiswa/tugas/${a.id}`}
                      className="flex items-center gap-3 rounded-xl p-2 outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{a.title}</p>
                        <p className="text-[12px] text-muted-foreground">{formatDateTime(a.dueAt)}</p>
                      </div>
                      <StatusBadge kind="submission" status={a.status} hideIcon className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

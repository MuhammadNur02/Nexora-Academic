import { RiArrowLeftLine, RiAwardLine, RiFileList3Line, RiUser3Line } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { CountdownTimer } from "@/components/shared/countdown-timer";
import { Markdown } from "@/components/shared/markdown";
import { SubmissionPanel } from "@/features/assignments";
import { getAssignmentDetail } from "@/features/assignments/queries";
import { formatExtensions } from "@/features/assignments/rules";
import { requireRole } from "@/lib/auth";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Detail Tugas" };

export default async function TugasDetailPage({ params }: PageProps<"/mahasiswa/tugas/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const profile = await requireRole("mahasiswa");
  const a = await getAssignmentDetail(profile, id);
  if (!a) notFound();

  const facts = [
    { icon: RiAwardLine, label: "Skor maks.", value: formatNumber(a.maxScore) },
    {
      icon: RiFileList3Line,
      label: "Berkas",
      value: `${formatExtensions(a.allowedExtensions)} · ${a.maxFileMb} MB`,
    },
    ...(a.lecturerName ? [{ icon: RiUser3Line, label: "Dosen", value: a.lecturerName }] : []),
  ];

  return (
    <div className="space-y-6">
      <Link
        href="/mahasiswa/tugas"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua tugas
      </Link>

      <header className="space-y-2">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">
          {a.courseCode} · {a.courseName} · Kelas {a.className}
          {a.meetingNumber && ` · Pertemuan ${a.meetingNumber}`}
        </p>
        <h1 className="text-[30px] font-medium md:text-[34px]">{a.title}</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
        <article className="space-y-6 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8">
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
                <Icon size={20} aria-hidden className="shrink-0 text-brand" />
                <div className="min-w-0">
                  <dt className="text-[12px] text-muted-foreground">{label}</dt>
                  <dd className="text-[14px] leading-snug font-medium">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <Markdown>{a.instructions}</Markdown>
          {!a.allowLate && (
            <p className="text-[13px] font-medium text-destructive">
              Tugas ini tidak menerima pengumpulan terlambat.
            </p>
          )}
        </article>

        <div className="space-y-4 lg:sticky lg:top-24">
          <CountdownTimer dueAt={a.dueAt} initialNowMs={a.nowMs} />
          <SubmissionPanel key={a.submission?.attempt ?? 0} assignment={a} />
        </div>
      </div>
    </div>
  );
}

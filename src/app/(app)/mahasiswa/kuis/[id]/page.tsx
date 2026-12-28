import {
  RiArrowLeftLine,
  RiCalendarEventLine,
  RiCheckboxCircleLine,
  RiHourglassLine,
  RiLockLine,
  RiTimerLine,
} from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Markdown } from "@/components/shared/markdown";
import { QuizRunner, StartQuizButton } from "@/features/quizzes";
import { getStudentQuiz } from "@/features/quizzes/queries";
import { quizKindLabel, quizWindow, toHundred } from "@/features/quizzes/rules";
import { requireRole } from "@/lib/auth";
import { formatDateTime, formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Kuis & Ujian" };

export default async function KuisDetailPage({ params }: PageProps<"/mahasiswa/kuis/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const profile = await requireRole("mahasiswa");
  const q = await getStudentQuiz(profile, id);
  if (!q) notFound();

  const label = `${q.courseCode} · ${q.courseName} · Kelas ${q.className}`;
  const back = (
    <Link
      href="/mahasiswa/kuis"
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
    >
      <RiArrowLeftLine size={16} aria-hidden />
      Semua kuis & ujian
    </Link>
  );

  if (q.attempt?.status === "in_progress") {
    return (
      <div className="space-y-4">
        {back}
        <QuizRunner
          attemptId={q.attempt.id}
          deadlineAt={q.attempt.deadline_at}
          initialNowMs={q.nowMs}
          title={`${quizKindLabel[q.kind]} · ${q.title}`}
          subtitle={`${label} · ${q.studentName}${q.studentNim ? ` (${q.studentNim})` : ""}`}
          questions={q.questions}
          initialAnswers={q.answers}
          initialFocusLost={q.focusLost}
        />
      </div>
    );
  }

  const phase = quizWindow(q, q.nowMs);
  const facts = [
    { icon: RiCalendarEventLine, label: "Dibuka", value: formatDateTime(q.opensAt) },
    { icon: RiLockLine, label: "Ditutup", value: formatDateTime(q.closesAt) },
    { icon: RiTimerLine, label: "Durasi", value: `${q.durationMinutes} menit` },
  ];

  return (
    <div className="space-y-6">
      {back}
      <header className="space-y-2">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">{label}</p>
        <h1 className="text-[30px] font-medium md:text-[34px]">
          {quizKindLabel[q.kind]} · {q.title}
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <article className="space-y-6 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8">
          <dl className="grid gap-3 sm:grid-cols-3">
            {facts.map(({ icon: Icon, label: l, value }) => (
              <div key={l} className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
                <Icon size={20} aria-hidden className="shrink-0 text-brand" />
                <div className="min-w-0">
                  <dt className="text-[12px] text-muted-foreground">{l}</dt>
                  <dd className="text-[14px] leading-snug font-medium">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          {q.description ? (
            <Markdown>{q.description}</Markdown>
          ) : (
            <p className="text-[14px] text-muted-foreground">Tidak ada petunjuk tambahan dari dosen.</p>
          )}
          <ul className="list-disc space-y-1 pl-5 text-[14px] text-muted-foreground">
            <li>Setiap mahasiswa hanya punya satu kesempatan mengerjakan.</li>
            <li>Jawaban tersimpan otomatis setiap kali Anda memilih atau mengetik.</li>
            <li>Jawaban dikumpulkan otomatis saat waktu habis atau jadwal ditutup.</li>
          </ul>
        </article>

        <aside className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card lg:sticky lg:top-24">
          {q.attempt?.status === "submitted" ? (
            <div className="space-y-4 text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
                <RiCheckboxCircleLine size={32} aria-hidden />
              </span>
              <div className="space-y-1">
                <p className="font-display text-xl font-semibold">Jawaban sudah dikumpulkan</p>
                {q.attempt.submitted_at && (
                  <p className="text-[13px] text-muted-foreground">
                    {formatDateTime(q.attempt.submitted_at)}
                  </p>
                )}
              </div>
              {q.attempt.score !== null && q.attempt.max_score !== null ? (
                <div className="rounded-2xl bg-surface-muted p-4">
                  <p className="text-[12px] text-muted-foreground">Nilai</p>
                  <p className="font-display text-4xl font-semibold tabular-nums">
                    {formatNumber(toHundred(q.attempt.score, q.attempt.max_score))}
                  </p>
                  <p className="text-[12px] text-muted-foreground tabular-nums">
                    {formatNumber(q.attempt.score)} dari {formatNumber(q.attempt.max_score)} poin
                  </p>
                </div>
              ) : (
                <p className="flex items-center justify-center gap-2 rounded-2xl bg-surface-muted p-4 text-[13px] text-muted-foreground">
                  <RiHourglassLine size={18} aria-hidden />
                  {q.attempt.needs_grading
                    ? "Menunggu penilaian esai oleh dosen."
                    : "Nilai akan diumumkan dosen."}
                </p>
              )}
            </div>
          ) : phase === "open" ? (
            <div className="space-y-4">
              <p className="font-display text-lg font-semibold">Siap mengerjakan?</p>
              <p className="text-[14px] text-muted-foreground">
                Waktu pengerjaan {q.durationMinutes} menit, dan tidak melewati jadwal tutup (
                {formatDateTime(q.closesAt)}).
              </p>
              <StartQuizButton quizId={q.id} durationMinutes={q.durationMinutes} />
            </div>
          ) : phase === "upcoming" ? (
            <div className="space-y-2 text-center">
              <p className="font-display text-lg font-semibold">Belum dibuka</p>
              <p className="text-[14px] text-muted-foreground">
                Bisa dikerjakan mulai {formatDateTime(q.opensAt)}.
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-center">
              <p className="font-display text-lg font-semibold">Sudah ditutup</p>
              <p className="text-[14px] text-muted-foreground">
                Anda tidak mengerjakan kuis ini sebelum jadwal ditutup.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

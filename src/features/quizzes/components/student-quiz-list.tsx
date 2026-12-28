import { RiArrowRightSLine, RiTimerLine } from "@remixicon/react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { type BadgeTone, Pill } from "@/components/shared/status-badge";
import { formatDateTime } from "@/lib/format";

import type { StudentQuizItem } from "../queries";
import { quizKindLabel, type StudentQuizState } from "../rules";

const stateBadge: Record<StudentQuizState, { tone: BadgeTone; label: string }> = {
  available: { tone: "success", label: "Bisa dikerjakan" },
  in_progress: { tone: "warning", label: "Sedang dikerjakan" },
  upcoming: { tone: "info", label: "Akan dibuka" },
  submitted: { tone: "neutral", label: "Sudah dikumpulkan" },
  missed: { tone: "danger", label: "Tidak dikerjakan" },
};

const groups: { title: string; states: StudentQuizState[] }[] = [
  { title: "Perlu dikerjakan", states: ["in_progress", "available"] },
  { title: "Akan datang", states: ["upcoming"] },
  { title: "Selesai", states: ["submitted", "missed"] },
];

/** Daftar kuis & ujian mahasiswa, dikelompokkan menurut status. */
export function StudentQuizList({
  items,
  showCourse = true,
}: {
  items: StudentQuizItem[];
  showCourse?: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState
          icon={RiTimerLine}
          title="Belum ada kuis atau ujian"
          description="Kuis dan ujian yang diterbitkan dosen akan muncul di sini, lengkap dengan jadwalnya."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {groups.map((g) => {
        const list = items.filter((i) => g.states.includes(i.state));
        if (!list.length) return null;
        return (
          <section key={g.title} aria-labelledby={`quiz-group-${g.states[0]}`} className="space-y-3">
            <h2 id={`quiz-group-${g.states[0]}`} className="text-[15px] font-semibold text-muted-foreground">
              {g.title} <span className="tabular-nums">({list.length})</span>
            </h2>
            <ul className="space-y-3">
              {list.map((q) => {
                const badge = stateBadge[q.state];
                return (
                  <li key={q.id}>
                    <Link
                      href={`/mahasiswa/kuis/${q.id}`}
                      className="flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card transition-colors outline-none hover:bg-surface-muted/40 focus-visible:ring-4 focus-visible:ring-ring/20"
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-[13px] font-bold text-brand">
                        {quizKindLabel[q.kind]}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{q.title}</p>
                          <Pill tone={badge.tone} label={badge.label} />
                        </div>
                        <p className="text-[13px] text-muted-foreground">
                          {showCourse && `${q.courseCode} · ${q.courseName} · `}
                          {formatDateTime(q.opensAt)} – {formatDateTime(q.closesAt)} · {q.durationMinutes}{" "}
                          menit
                        </p>
                      </div>
                      <RiArrowRightSLine aria-hidden className="hidden text-muted-foreground sm:block" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

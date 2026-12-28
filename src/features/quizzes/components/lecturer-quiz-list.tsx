import {
  RiAddLine,
  RiCheckboxMultipleLine,
  RiFileEditLine,
  RiFileList3Line,
  RiTimerLine,
} from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { formatDate, formatNumber, formatTime } from "@/lib/format";

import type { LecturerQuizItem } from "../queries";
import { quizKindLabel, quizWindow } from "../rules";

type Props = { classId: string; items: LecturerQuizItem[]; students: number; nowMs: number };

type Status = { label: string; tone: string; action: string; href: "edit" | "hasil" };

function statusOf(q: LecturerQuizItem, nowMs: number): Status {
  if (!q.isPublished)
    return {
      label: "Draf",
      tone: "bg-foreground/5 text-muted-foreground",
      action: "Edit soal",
      href: "edit",
    };
  if (q.needsGrading > 0)
    return { label: "Perlu dinilai", tone: "bg-brand-soft text-brand", action: "Nilai esai", href: "hasil" };
  const phase = quizWindow(q, nowMs);
  if (phase === "open")
    return { label: "Berlangsung", tone: "bg-success-soft text-success", action: "Pantau", href: "hasil" };
  if (phase === "upcoming")
    return {
      label: "Terjadwal",
      tone: "bg-foreground/5 text-muted-foreground",
      action: "Edit soal",
      href: "edit",
    };
  return {
    label: "Selesai",
    tone: "bg-foreground/5 text-muted-foreground",
    action: "Lihat hasil",
    href: "hasil",
  };
}

/** "27 Des – 10 Jan 2027, 10.47"; hari sama → "16 Jan 2027, 12.47–14.17". */
function scheduleLabel(opensAt: string, closesAt: string) {
  const o = formatDate(opensAt);
  const c = formatDate(closesAt);
  if (o === c) return `${c}, ${formatTime(opensAt)}–${formatTime(closesAt)}`;
  const oy = o.slice(-4);
  return `${oy === c.slice(-4) ? o.slice(0, -5) : o} – ${c}, ${formatTime(closesAt)}`;
}

function questionMeta(q: LecturerQuizItem) {
  if (q.questionCount === 0) return "Belum ada soal";
  if (q.essayCount === 0) return `${q.questionCount} soal pilihan ganda`;
  if (q.objectiveCount === 0) return `${q.questionCount} soal esai`;
  return `${q.objectiveCount} pilihan ganda + ${q.essayCount} esai`;
}

/** Kuis & ujian kelas dosen — tabel: jadwal, pengumpulan, rata-rata, status, aksi (FR-QZ). */
export function LecturerQuizList({ classId, items, students, nowMs }: Props) {
  const base = `/dosen/kelas/${classId}/kuis`;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-[20px] font-semibold">Kuis &amp; Ujian</h2>
          <span className="rounded-full bg-foreground/5 px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground tabular-nums">
            {items.length}
          </span>
        </div>
        <Button asChild className="rounded-full">
          <Link href={`${base}/baru`}>
            <RiAddLine aria-hidden />
            Buat kuis / ujian
          </Link>
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-strong bg-card/70">
          <EmptyState
            icon={RiTimerLine}
            title="Belum ada kuis atau ujian"
            description="Buat kuis, UTS, atau UAS daring. Soal pilihan ganda dinilai otomatis, esai dinilai setelah dikumpulkan."
            action={
              <ul className="mt-1 flex flex-wrap justify-center gap-2" aria-label="Jenis soal yang didukung">
                {[
                  { icon: RiCheckboxMultipleLine, label: "Pilihan ganda" },
                  { icon: RiFileEditLine, label: "Esai" },
                  { icon: RiFileList3Line, label: "UTS / UAS" },
                ].map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-medium"
                  >
                    <Icon size={14} className="text-gold" aria-hidden />
                    {label}
                  </li>
                ))}
              </ul>
            }
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div
            aria-hidden
            className="hidden grid-cols-[minmax(0,1.9fr)_minmax(0,1.3fr)_minmax(0,1fr)_80px_120px_120px] gap-4 border-b border-border bg-foreground/[0.02] px-6 py-3.5 text-[12px] font-semibold text-muted-foreground md:grid"
          >
            <span>Kuis / ujian</span>
            <span>Jadwal</span>
            <span>Dikumpulkan</span>
            <span>Rata-rata</span>
            <span>Status</span>
            <span />
          </div>
          <ul className="divide-y divide-border">
            {items.map((q) => {
              const st = statusOf(q, nowMs);
              const pct = students > 0 ? Math.min(q.submitted / students, 1) : 0;
              const titleId = `kuis-${q.id}`;
              return (
                <li
                  key={q.id}
                  className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.9fr)_minmax(0,1.3fr)_minmax(0,1fr)_80px_120px_120px] md:items-center md:gap-4 md:px-6 md:py-[18px]"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      id={titleId}
                      href={`${base}/${q.id}`}
                      className="block truncate text-[15px] font-semibold outline-none hover:underline focus-visible:underline"
                    >
                      {q.title}
                    </Link>
                    <p className="text-[13px] text-muted-foreground">
                      {quizKindLabel[q.kind]} · {questionMeta(q)} · {q.durationMinutes} menit
                    </p>
                  </div>
                  <p className="text-[13px] tabular-nums">
                    <span className="text-muted-foreground md:hidden">Jadwal: </span>
                    {scheduleLabel(q.opensAt, q.closesAt)}
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-[13px] tabular-nums">
                      {q.submitted} / {students} mahasiswa
                      {q.inProgress > 0 && (
                        <span className="text-muted-foreground"> · {q.inProgress} mengerjakan</span>
                      )}
                    </p>
                    <div
                      role="meter"
                      aria-label={`Dikumpulkan ${q.title}`}
                      aria-valuemin={0}
                      aria-valuemax={students}
                      aria-valuenow={q.submitted}
                      className="h-1.5 max-w-[150px] overflow-hidden rounded-full bg-foreground/6"
                    >
                      <div
                        className={cn("h-full rounded-full", pct >= 1 ? "bg-primary" : "bg-gold")}
                        style={{ width: `${pct * 100}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[14px] font-semibold tabular-nums">
                    <span className="text-[13px] font-normal text-muted-foreground md:hidden">
                      Rata-rata:{" "}
                    </span>
                    {q.average === null ? "–" : formatNumber(Math.round(q.average * 10) / 10)}
                  </p>
                  <div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap",
                        st.tone,
                      )}
                    >
                      {st.label}
                    </span>
                  </div>
                  <div className="md:text-right">
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-[34px] rounded-full text-[13px] font-semibold"
                    >
                      <Link
                        href={st.href === "edit" ? `${base}/${q.id}` : `${base}/${q.id}/hasil`}
                        aria-describedby={titleId}
                      >
                        {st.action}
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

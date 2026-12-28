import { RiAddLine, RiArrowRightSLine, RiTaskLine } from "@remixicon/react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDateTime } from "@/lib/format";

import type { LecturerAssignmentItem } from "../assignment-queries";

export function LecturerAssignmentList({
  classId,
  items,
}: {
  classId: string;
  items: LecturerAssignmentItem[];
}) {
  const base = `/dosen/kelas/${classId}/tugas`;
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button asChild>
          <Link href={`${base}/baru`}>
            <RiAddLine aria-hidden />
            Buat tugas
          </Link>
        </Button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiTaskLine}
            title="Belum ada tugas"
            description="Tugas yang dipublikasikan langsung muncul di halaman mahasiswa."
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => {
            const toGrade = a.submitted - a.graded;
            return (
              <li key={a.id}>
                <Link
                  href={`${base}/${a.id}`}
                  className="flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card transition-colors outline-none hover:bg-surface-muted/40 focus-visible:ring-4 focus-visible:ring-ring/20"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{a.title}</p>
                      {!a.isPublished && <Pill tone="neutral" label="Draf" />}
                      {a.isPublished && a.closed && <Pill tone="neutral" label="Ditutup" />}
                      {toGrade > 0 && <Pill tone="warning" label={`${toGrade} perlu dinilai`} />}
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                      {a.meeting ? `Pertemuan ${a.meeting} · ` : ""}Tenggat {formatDateTime(a.dueAt)} · Skor
                      maks. {a.maxScore}
                    </p>
                  </div>
                  <div className="w-full space-y-1 sm:w-48">
                    <p className="flex justify-between text-[12px] text-muted-foreground">
                      <span>Terkumpul</span>
                      <span className="font-medium text-foreground tabular-nums">
                        {a.submitted}/{a.students}
                      </span>
                    </p>
                    <Progress
                      value={a.students ? (a.submitted / a.students) * 100 : 0}
                      aria-label={`${a.submitted} dari ${a.students} mengumpulkan`}
                      className="h-1.5"
                    />
                  </div>
                  <RiArrowRightSLine aria-hidden className="hidden text-muted-foreground sm:block" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

"use client";

import { RiDownload2Line, RiExternalLinkLine, RiFileTextLine, RiInboxLine } from "@remixicon/react";
import { cn } from "cn";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatFileSize } from "@/lib/format";

import { getSubmissionPreviewUrlAction, gradeSubmissionAction } from "../assignment-actions";
import type { ReviewRow } from "../assignment-queries";

type Filter = "all" | "ungraded" | "missing";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "ungraded", label: "Perlu dinilai" },
  { value: "missing", label: "Belum mengumpulkan" },
];

/** FR-TGS-04/05 — tabel pengumpulan + panel penilaian dengan pratinjau berkas. */
export function AssignmentReview({ rows, maxScore }: { rows: ReviewRow[]; maxScore: number }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = useMemo(
    () =>
      rows.filter((r) =>
        filter === "all"
          ? true
          : filter === "missing"
            ? r.status === "missing"
            : r.status === "submitted" || r.status === "late",
      ),
    [rows, filter],
  );
  const counts = {
    all: rows.length,
    ungraded: rows.filter((r) => r.status === "submitted" || r.status === "late").length,
    missing: rows.filter((r) => r.status === "missing").length,
  };
  const open = rows.find((r) => r.submission?.id === openId) ?? null;

  /** Berikutnya: pengumpulan belum dinilai setelah baris saat ini (urut NIM), berputar. */
  function nextUngraded(afterId: string): string | null {
    const subs = rows.filter((r) => r.submission);
    const i = subs.findIndex((r) => r.submission?.id === afterId);
    for (let k = 1; k < subs.length; k++) {
      const r = subs[(i + k) % subs.length];
      if (r && r.status !== "graded" && r.submission) return r.submission.id;
    }
    return null;
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState icon={RiInboxLine} title="Belum ada peserta di kelas ini" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="Saring pengumpulan"
        className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-surface-muted p-1"
      >
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-colors",
              filter === f.value
                ? "bg-surface text-foreground shadow-card"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
            <span className="rounded-full bg-background px-1.5 text-[12px] tabular-nums">
              {counts[f.value]}
            </span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[720px] text-left text-[14px]">
          <caption className="sr-only">Daftar pengumpulan tugas</caption>
          <thead className="border-b border-border text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                Mahasiswa
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Dikumpulkan
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Skor
              </th>
              <th scope="col" className="px-5 py-3 text-right font-medium">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.studentId} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  <p className="font-medium">{r.name}</p>
                  <p className="font-mono text-[12px] text-muted-foreground">{r.nim}</p>
                </td>
                <td className="px-5 py-3">
                  <StatusBadge kind="submission" status={r.status === "missing" ? "pending" : r.status} />
                </td>
                <td className="px-5 py-3 text-[13px] text-muted-foreground">
                  {r.submission ? (
                    <>
                      {formatDateTime(r.submission.submittedAt)}
                      {r.submission.attempt > 1 && ` · percobaan ${r.submission.attempt}`}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {r.submission?.score ?? "—"}
                  {r.submission?.score !== null && r.submission?.score !== undefined && (
                    <span className="font-normal text-muted-foreground">/{maxScore}</span>
                  )}
                </td>
                <td className="px-5 py-3 text-right">
                  {r.submission && (
                    <Button
                      size="sm"
                      variant={r.status === "graded" ? "ghost" : "secondary"}
                      onClick={() => setOpenId(r.submission?.id ?? null)}
                    >
                      {r.status === "graded" ? "Ubah nilai" : "Nilai"}
                      <span className="sr-only"> {r.name}</span>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                  {filter === "ungraded"
                    ? "Semua pengumpulan sudah dinilai."
                    : "Semua peserta sudah mengumpulkan."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
          {open?.submission && (
            <GradingPanel
              key={open.submission.id}
              row={open}
              maxScore={maxScore}
              hasNext={nextUngraded(open.submission.id) !== null}
              onSaved={(goNext) => {
                const id = open.submission?.id;
                if (!id) return;
                const next = goNext ? nextUngraded(id) : null;
                setOpenId(next);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function GradingPanel({
  row,
  maxScore,
  hasNext,
  onSaved,
}: {
  row: ReviewRow;
  maxScore: number;
  hasNext: boolean;
  onSaved: (goNext: boolean) => void;
}) {
  const sub = row.submission;
  const [score, setScore] = useState(
    sub?.score !== null && sub?.score !== undefined ? String(sub.score) : "",
  );
  const [feedback, setFeedback] = useState(sub?.feedback ?? "");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isPdf = sub?.mimeType === "application/pdf";

  const subId = sub?.id;
  useEffect(() => {
    if (!subId || !isPdf) return;
    let alive = true;
    void getSubmissionPreviewUrlAction({ submissionId: subId, download: false }).then((r) => {
      if (alive && r.ok) setPreview(r.data.url);
    });
    return () => {
      alive = false;
    };
  }, [subId, isPdf]);

  if (!sub) return null;

  async function download() {
    if (!sub) return;
    const r = await getSubmissionPreviewUrlAction({ submissionId: sub.id, download: true });
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    window.location.assign(r.data.url);
  }

  function save(goNext: boolean) {
    if (!sub) return;
    setError(null);
    const n = Number(score.replace(",", "."));
    if (score.trim() === "" || Number.isNaN(n) || n < 0 || n > maxScore) {
      setError(`Skor harus angka 0–${maxScore}`);
      return;
    }
    startTransition(async () => {
      const r = await gradeSubmissionAction({
        submissionId: sub.id,
        score: n,
        feedback: feedback || undefined,
      });
      if (!r.ok) {
        setError(r.fieldErrors?.score?.[0] ?? r.error);
        return;
      }
      toast.success(`Nilai ${row.name} disimpan`);
      onSaved(goNext);
    });
  }

  return (
    <>
      <SheetHeader className="border-b border-border">
        <SheetTitle>{row.name}</SheetTitle>
        <SheetDescription>
          {row.nim} · dikumpulkan {formatDateTime(sub.submittedAt)}
          {row.status === "late" && " · terlambat"}
        </SheetDescription>
      </SheetHeader>
      <div className="space-y-5 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <RiFileTextLine size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{sub.fileName}</p>
            <p className="text-[12px] text-muted-foreground">{formatFileSize(sub.fileSize)}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={download}>
            <RiDownload2Line aria-hidden />
            Unduh
          </Button>
        </div>

        {isPdf &&
          (preview ? (
            <div className="space-y-1">
              <iframe
                src={preview}
                title={`Pratinjau ${sub.fileName}`}
                className="h-[60vh] w-full rounded-2xl border border-border bg-surface-muted"
              />
              <a
                href={preview}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
              >
                <RiExternalLinkLine size={14} aria-hidden />
                Buka di tab baru
              </a>
            </div>
          ) : (
            <div
              className="h-[60vh] animate-pulse rounded-2xl bg-surface-muted"
              aria-label="Memuat pratinjau"
            />
          ))}
        {!isPdf && (
          <p className="text-[13px] text-muted-foreground">
            Pratinjau hanya tersedia untuk PDF — unduh berkas untuk membukanya.
          </p>
        )}

        {sub.note && (
          <div className="rounded-2xl border border-border p-3">
            <p className="text-[12px] font-medium text-muted-foreground">Catatan mahasiswa</p>
            <p className="mt-1 text-[14px] whitespace-pre-wrap">{sub.note}</p>
          </div>
        )}

        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save(hasNext);
          }}
        >
          <Field data-invalid={Boolean(error) || undefined}>
            <FieldLabel htmlFor="grade-score">Skor (0–{maxScore})</FieldLabel>
            <Input
              id="grade-score"
              inputMode="decimal"
              value={score}
              autoFocus
              aria-invalid={Boolean(error) || undefined}
              onChange={(e) => setScore(e.target.value)}
              className="max-w-40 text-lg font-semibold tabular-nums"
            />
            <FieldError errors={error ? [{ message: error }] : []} />
          </Field>
          <Field>
            <FieldLabel htmlFor="grade-feedback">Feedback (opsional)</FieldLabel>
            <Textarea
              id="grade-feedback"
              rows={4}
              maxLength={5000}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant={hasNext ? "secondary" : "default"}
              loading={pending && !hasNext}
              disabled={pending}
              onClick={() => save(false)}
            >
              Simpan
            </Button>
            {hasNext && (
              <Button type="submit" loading={pending}>
                Simpan &amp; Berikutnya
              </Button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}

"use client";

import { RiCheckDoubleLine, RiFileTextLine, RiSendPlaneLine } from "@remixicon/react";
import { cn } from "cn";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";

import { gradeEssayAction, pushQuizToGradesAction } from "../actions";
import type { EssayToGrade, ResultRow } from "../queries";
import { type QuizKind, toHundred } from "../rules";

function EssayGradeForm({ essay }: { essay: EssayToGrade }) {
  const [points, setPoints] = useState(essay.awarded === null ? "" : String(essay.awarded));
  const [feedback, setFeedback] = useState(essay.feedback ?? "");
  const [pending, startTransition] = useTransition();
  const idp = `${essay.attemptId}-${essay.questionId}`;

  return (
    <form
      noValidate
      className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        const value = Number(points);
        if (points === "" || Number.isNaN(value) || value < 0 || value > essay.points) {
          toast.error(`Nilai harus antara 0 dan ${essay.points}`);
          return;
        }
        startTransition(async () => {
          const r = await gradeEssayAction({
            attemptId: essay.attemptId,
            questionId: essay.questionId,
            points: value,
            feedback,
          });
          if (r.ok) toast.success(`Esai ${essay.studentName} dinilai`);
          else toast.error(r.error);
        });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px] font-semibold">{essay.studentName}</p>
        {essay.awarded === null ? (
          <Pill tone="warning" label="Belum dinilai" />
        ) : (
          <Pill tone="success" label="Dinilai" />
        )}
      </div>
      <p className="text-[13px] text-muted-foreground">{essay.prompt}</p>
      <blockquote className="rounded-2xl bg-surface-muted p-4 text-[14px] whitespace-pre-wrap">
        {essay.essay || <span className="text-muted-foreground italic">(tidak dijawab)</span>}
      </blockquote>
      <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto] sm:items-end">
        <Field>
          <FieldLabel htmlFor={`pts-${idp}`}>Nilai (maks {essay.points})</FieldLabel>
          <Input
            id={`pts-${idp}`}
            type="number"
            inputMode="decimal"
            min={0}
            max={essay.points}
            step="any"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`fb-${idp}`}>Umpan balik (opsional)</FieldLabel>
          <Textarea
            id={`fb-${idp}`}
            rows={1}
            maxLength={2000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </Field>
        <Button type="submit" loading={pending}>
          Simpan nilai
        </Button>
      </div>
    </form>
  );
}

/** Rekap nilai per mahasiswa + penilaian esai + kirim UTS/UAS ke gradebook. */
export function QuizResultsView({
  quizId,
  kind,
  rows,
  essays,
}: {
  quizId: string;
  kind: QuizKind;
  rows: ResultRow[];
  essays: EssayToGrade[];
}) {
  const [pending, startTransition] = useTransition();
  const submitted = rows.filter((r) => r.status === "submitted");
  const pendingEssays = submitted.filter((r) => r.needsGrading).length;
  const scored = submitted.filter((r) => r.score !== null && r.maxScore);
  const avg = scored.length
    ? scored.reduce((s, r) => s + toHundred(r.score ?? 0, r.maxScore ?? 1), 0) / scored.length
    : null;
  const canPush = kind !== "kuis";

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Sudah mengumpulkan", value: `${submitted.length} / ${rows.length}` },
          {
            label: "Rata-rata (skala 100)",
            value: avg === null ? "—" : avg.toLocaleString("id-ID", { maximumFractionDigits: 1 }),
          },
          { label: "Esai belum dinilai", value: String(pendingEssays) },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl border border-border bg-card p-5 shadow-card">
            <p className="text-[13px] text-muted-foreground">{s.label}</p>
            <p className="font-display text-[28px] font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {canPush && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-brand-soft p-5">
          <p className="max-w-xl text-[14px]">
            Kirim nilai {kind === "uts" ? "UTS" : "UAS"} (skala 100) ke komponen nilai kelas. Nilai yang sudah
            final tidak diubah.
          </p>
          <Button
            loading={pending}
            disabled={pendingEssays > 0 || submitted.length === 0}
            onClick={() =>
              startTransition(async () => {
                const r = await pushQuizToGradesAction({ quizId });
                if (!r.ok) toast.error(r.error);
                else
                  toast.success(
                    `${r.data.updated} nilai diperbarui${r.data.skipped ? `, ${r.data.skipped} dilewati (sudah final)` : ""}`,
                  );
              })
            }
          >
            <RiSendPlaneLine aria-hidden />
            Kirim ke nilai
          </Button>
        </div>
      )}

      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <h2 className="border-b border-border px-5 py-4 text-[16px] font-semibold">Rekap mahasiswa</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[14px]">
            <thead className="bg-surface-muted text-left text-[12px] text-muted-foreground uppercase">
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
                  Keluar tab
                </th>
                <th scope="col" className="px-5 py-3 text-right font-medium">
                  Skor
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId} className="border-t border-border">
                  <td className="px-5 py-3">
                    <p className="font-medium">{r.name}</p>
                    {r.nim && <p className="text-[12px] text-muted-foreground tabular-nums">{r.nim}</p>}
                  </td>
                  <td className="px-5 py-3">
                    {r.status === "submitted" ? (
                      r.needsGrading ? (
                        <Pill tone="warning" label="Esai perlu dinilai" />
                      ) : (
                        <Pill tone="success" label="Selesai" />
                      )
                    ) : r.status === "in_progress" ? (
                      <Pill tone="info" label="Sedang mengerjakan" />
                    ) : (
                      <Pill tone="neutral" label="Belum mengerjakan" />
                    )}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {r.submittedAt ? formatDateTime(r.submittedAt) : "—"}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {r.attemptId === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : r.focusLost > 0 ? (
                      <span
                        className={cn(
                          "font-semibold",
                          r.focusLost >= 3 ? "text-destructive" : "text-warning",
                        )}
                        title="Jumlah kali mahasiswa berpindah tab/jendela saat mengerjakan"
                      >
                        {r.focusLost}×
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">
                    {r.score !== null && r.maxScore !== null
                      ? `${r.score.toLocaleString("id-ID")} / ${r.maxScore.toLocaleString("id-ID")}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <RiFileTextLine aria-hidden size={20} />
          Penilaian esai
        </h2>
        {essays.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card shadow-card">
            <EmptyState icon={RiCheckDoubleLine} size="compact" title="Tidak ada esai untuk dinilai" />
          </div>
        ) : (
          essays.map((e) => <EssayGradeForm key={`${e.attemptId}-${e.questionId}`} essay={e} />)
        )}
      </section>
    </div>
  );
}

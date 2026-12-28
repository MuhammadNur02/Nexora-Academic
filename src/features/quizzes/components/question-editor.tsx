"use client";

import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiCheckboxCircleFill,
  RiCheckboxBlankCircleLine,
  RiDeleteBinLine,
  RiEditLine,
  RiLockLine,
} from "@remixicon/react";
import { cn } from "cn";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { deleteQuestionAction, moveQuestionAction, saveQuestionAction } from "../actions";
import type { EditorQuestion } from "../queries";
import { OPTION_KEYS, type QuestionKind, questionKindLabel, TRUE_FALSE_OPTIONS } from "../rules";

type Draft = {
  kind: QuestionKind;
  prompt: string;
  points: string;
  options: string[];
  correctIndex: number | null;
};
type Errors = Record<string, string[] | undefined>;

const emptyDraft = (kind: QuestionKind = "mcq"): Draft => ({
  kind,
  prompt: "",
  points: kind === "essay" ? "10" : "2",
  options: kind === "mcq" ? ["", "", "", ""] : [],
  correctIndex: null,
});

function QuestionForm({
  quizId,
  initial,
  onDone,
}: {
  quizId: string;
  initial?: EditorQuestion;
  onDone: () => void;
}) {
  const [d, setD] = useState<Draft>(() =>
    initial
      ? {
          kind: initial.kind,
          prompt: initial.prompt,
          points: String(initial.points),
          options: initial.kind === "mcq" ? initial.options : [],
          correctIndex: initial.correctIndex,
        }
      : emptyDraft(),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Draft>) => setD((cur) => ({ ...cur, ...patch }));
  const idp = initial?.id ?? "new";

  return (
    <form
      noValidate
      className="space-y-5 rounded-3xl border border-brand/40 bg-card p-5 shadow-card md:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await saveQuestionAction({
            quizId,
            id: initial?.id,
            kind: d.kind,
            prompt: d.prompt,
            points: d.points,
            options: d.options,
            correctIndex: d.kind === "essay" ? null : d.correctIndex,
          });
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            if (!r.fieldErrors) toast.error(r.error);
            return;
          }
          toast.success(initial ? "Soal diperbarui" : "Soal ditambahkan");
          onDone();
        });
      }}
    >
      <fieldset className="space-y-2">
        <legend className="text-[14px] font-medium">Jenis soal</legend>
        <div className="flex w-fit gap-1 rounded-full bg-surface-muted p-1">
          {(Object.keys(questionKindLabel) as QuestionKind[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={d.kind === k}
              onClick={() => setD((cur) => ({ ...emptyDraft(k), prompt: cur.prompt }))}
              className={cn(
                "h-9 rounded-full px-4 text-[13px] font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                d.kind === k
                  ? "bg-surface text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {questionKindLabel[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <Field data-invalid={Boolean(errors.prompt) || undefined}>
          <FieldLabel htmlFor={`q-prompt-${idp}`}>Pertanyaan</FieldLabel>
          <Textarea
            id={`q-prompt-${idp}`}
            rows={3}
            maxLength={4000}
            value={d.prompt}
            onChange={(e) => set({ prompt: e.target.value })}
            aria-invalid={Boolean(errors.prompt) || undefined}
          />
          <FieldError errors={errors.prompt?.map((message) => ({ message }))} />
        </Field>
        <Field data-invalid={Boolean(errors.points) || undefined}>
          <FieldLabel htmlFor={`q-points-${idp}`}>Poin</FieldLabel>
          <Input
            id={`q-points-${idp}`}
            type="number"
            inputMode="decimal"
            min={0.5}
            step="any"
            value={d.points}
            onChange={(e) => set({ points: e.target.value })}
          />
          <FieldError errors={errors.points?.map((message) => ({ message }))} />
        </Field>
      </div>

      {d.kind !== "essay" && (
        <fieldset className="space-y-2">
          <legend className="text-[14px] font-medium">
            {d.kind === "mcq" ? "Pilihan jawaban — klik lingkaran untuk menandai kunci" : "Kunci jawaban"}
          </legend>
          {(d.kind === "mcq" ? d.options : [...TRUE_FALSE_OPTIONS]).map((opt, i) => {
            const on = d.correctIndex === i;
            return (
              <div key={i} className={cn("flex items-center gap-2 rounded-2xl p-2", on && "bg-success-soft")}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`Jadikan pilihan ${OPTION_KEYS[i]} kunci jawaban`}
                  onClick={() => set({ correctIndex: i })}
                  className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/20"
                >
                  {on ? (
                    <RiCheckboxCircleFill size={22} aria-hidden className="text-success" />
                  ) : (
                    <RiCheckboxBlankCircleLine size={22} aria-hidden className="text-muted-foreground" />
                  )}
                </button>
                <span className="w-5 text-[13px] font-bold text-muted-foreground">{OPTION_KEYS[i]}</span>
                {d.kind === "mcq" ? (
                  <>
                    <Input
                      aria-label={`Pilihan ${OPTION_KEYS[i]}`}
                      value={opt}
                      maxLength={500}
                      onChange={(e) =>
                        set({ options: d.options.map((o, j) => (j === i ? e.target.value : o)) })
                      }
                    />
                    {d.options.length > 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus pilihan ${OPTION_KEYS[i]}`}
                        onClick={() =>
                          set({
                            options: d.options.filter((_, j) => j !== i),
                            correctIndex:
                              d.correctIndex === null || d.correctIndex === i
                                ? null
                                : d.correctIndex > i
                                  ? d.correctIndex - 1
                                  : d.correctIndex,
                          })
                        }
                      >
                        <RiDeleteBinLine aria-hidden />
                      </Button>
                    )}
                  </>
                ) : (
                  <span className="text-[14px] font-medium">{opt}</span>
                )}
              </div>
            );
          })}
          {d.kind === "mcq" && d.options.length < 6 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => set({ options: [...d.options, ""] })}
            >
              <RiAddLine aria-hidden />
              Tambah pilihan
            </Button>
          )}
          {(errors.options ?? errors.correctIndex) && (
            <p role="alert" className="text-[13px] text-destructive">
              {(errors.options ?? errors.correctIndex)?.[0]}
            </p>
          )}
        </fieldset>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          {initial ? "Simpan soal" : "Tambah soal"}
        </Button>
      </div>
    </form>
  );
}

/** Daftar soal + form tambah/ubah. Terkunci (hanya baca) setelah ada pengerjaan. */
export function QuestionEditor({
  quizId,
  questions,
  locked,
}: {
  quizId: string;
  questions: EditorQuestion[];
  locked: boolean;
}) {
  const [editing, setEditing] = useState<string | "new" | null>(questions.length ? null : "new");
  const [pending, startTransition] = useTransition();
  const total = questions.reduce((s, q) => s + q.points, 0);

  const move = (id: string, direction: "up" | "down") =>
    startTransition(async () => {
      const r = await moveQuestionAction({ quizId, id, direction });
      if (!r.ok) toast.error(r.error);
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold">
          Soal{" "}
          <span className="text-muted-foreground tabular-nums">
            ({questions.length} · {total.toLocaleString("id-ID")} poin)
          </span>
        </h2>
        {locked && (
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <RiLockLine size={16} aria-hidden />
            Soal terkunci karena sudah dikerjakan
          </p>
        )}
      </div>

      {questions.length === 0 && editing !== "new" && (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiEditLine}
            title="Belum ada soal"
            description="Tambahkan soal pilihan ganda, benar/salah, atau esai."
          />
        </div>
      )}

      <ol className="space-y-3">
        {questions.map((q, i) =>
          editing === q.id ? (
            <li key={q.id}>
              <QuestionForm quizId={quizId} initial={q} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={q.id} className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-[13px] font-bold tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[15px] font-medium whitespace-pre-wrap">{q.prompt}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {questionKindLabel[q.kind]} · {q.points.toLocaleString("id-ID")} poin
                  </p>
                </div>
                {!locked && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Naikkan soal ${i + 1}`}
                      disabled={i === 0 || pending}
                      onClick={() => move(q.id, "up")}
                    >
                      <RiArrowUpLine aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Turunkan soal ${i + 1}`}
                      disabled={i === questions.length - 1 || pending}
                      onClick={() => move(q.id, "down")}
                    >
                      <RiArrowDownLine aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ubah soal ${i + 1}`}
                      onClick={() => setEditing(q.id)}
                    >
                      <RiEditLine aria-hidden />
                    </Button>
                    <ConfirmAction
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={`Hapus soal ${i + 1}`}>
                          <RiDeleteBinLine aria-hidden />
                        </Button>
                      }
                      title={`Hapus soal ${i + 1}?`}
                      description="Soal dan kunci jawabannya akan dihapus."
                      confirmLabel="Hapus"
                      onConfirm={() => deleteQuestionAction({ quizId, id: q.id })}
                      successMessage="Soal dihapus"
                    />
                  </div>
                )}
              </div>
              {q.kind !== "essay" && (
                <ul className="grid gap-1.5 pl-11 sm:grid-cols-2">
                  {q.options.map((o, j) => (
                    <li
                      key={j}
                      className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-2 text-[13px]",
                        q.correctIndex === j
                          ? "bg-success-soft font-medium text-success"
                          : "bg-surface-muted",
                      )}
                    >
                      <span className="font-bold">{OPTION_KEYS[j]}.</span> {o}
                      {q.correctIndex === j && <span className="sr-only">(kunci jawaban)</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ),
        )}
      </ol>

      {!locked &&
        (editing === "new" ? (
          <QuestionForm quizId={quizId} onDone={() => setEditing(null)} />
        ) : (
          <Button variant="outline" className="h-14 w-full border-dashed" onClick={() => setEditing("new")}>
            <RiAddLine aria-hidden />
            Tambah soal
          </Button>
        ))}
    </div>
  );
}

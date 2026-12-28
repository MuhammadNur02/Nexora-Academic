"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toWibInput } from "@/features/teaching/assignment-rules";

import { createQuizAction, updateQuizAction } from "../actions";
import { type QuizKind, quizKindLabel } from "../rules";

type Initial = {
  id: string;
  kind: QuizKind;
  title: string;
  description: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  shuffleQuestions: boolean;
  showScore: boolean;
};

type Errors = Record<string, string[] | undefined>;

/** Buat / ubah pengaturan kuis. Jadwal diisi dalam WIB. */
export function QuizSettingsForm({
  classId,
  initial,
  locked,
}: {
  classId: string;
  initial?: Initial;
  locked?: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<QuizKind>(initial?.kind ?? "kuis");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [opensAt, setOpensAt] = useState(initial ? toWibInput(initial.opensAt) : "");
  const [closesAt, setClosesAt] = useState(initial ? toWibInput(initial.closesAt) : "");
  const [duration, setDuration] = useState(String(initial?.durationMinutes ?? 30));
  const [shuffle, setShuffle] = useState(initial?.shuffleQuestions ?? true);
  const [showScore, setShowScore] = useState(initial?.showScore ?? false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const err = (k: string) => errors[k]?.map((message) => ({ message }));
  const invalid = (k: string) => Boolean(errors[k]) || undefined;

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setFormError(null);
        startTransition(async () => {
          const payload = {
            classId,
            kind,
            title,
            description,
            opensAt,
            closesAt,
            durationMinutes: duration,
            shuffleQuestions: shuffle,
            showScore,
          };
          const r = initial
            ? await updateQuizAction({ ...payload, id: initial.id })
            : await createQuizAction(payload);
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            if (!r.fieldErrors) setFormError(r.error);
            return;
          }
          setErrors({});
          toast.success(initial ? "Pengaturan disimpan" : "Kuis dibuat — lanjutkan dengan menambah soal");
          if (!initial) router.push(`/dosen/kelas/${classId}/kuis/${r.data.id}`);
        });
      }}
    >
      {locked && (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-[13px] text-warning">
          Sudah ada mahasiswa yang mengerjakan. Jenis, waktu mulai, durasi, dan pengacakan terkunci; judul,
          petunjuk, waktu tutup, dan tampilan nilai masih bisa diubah.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
        <Field>
          <FieldLabel htmlFor="quiz-kind">Jenis</FieldLabel>
          <Select value={kind} onValueChange={(v) => setKind(v as QuizKind)} disabled={locked}>
            <SelectTrigger id="quiz-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(quizKindLabel) as QuizKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {quizKindLabel[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={invalid("title")}>
          <FieldLabel htmlFor="quiz-title">Judul</FieldLabel>
          <Input
            id="quiz-title"
            value={title}
            maxLength={200}
            aria-invalid={invalid("title")}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="mis. Kuis 3: Normalisasi"
          />
          <FieldError errors={err("title")} />
        </Field>
      </div>

      <Field data-invalid={invalid("description")}>
        <FieldLabel htmlFor="quiz-desc">Petunjuk (opsional)</FieldLabel>
        <MarkdownEditor
          id="quiz-desc"
          value={description}
          onChange={setDescription}
          rows={5}
          maxLength={4000}
        />
        <FieldError errors={err("description")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field data-invalid={invalid("opensAt")}>
          <FieldLabel htmlFor="quiz-open">Dibuka (WIB)</FieldLabel>
          <Input
            id="quiz-open"
            type="datetime-local"
            value={opensAt}
            disabled={locked}
            aria-invalid={invalid("opensAt")}
            onChange={(e) => setOpensAt(e.target.value)}
          />
          <FieldError errors={err("opensAt")} />
        </Field>
        <Field data-invalid={invalid("closesAt")}>
          <FieldLabel htmlFor="quiz-close">Ditutup (WIB)</FieldLabel>
          <Input
            id="quiz-close"
            type="datetime-local"
            value={closesAt}
            aria-invalid={invalid("closesAt")}
            onChange={(e) => setClosesAt(e.target.value)}
          />
          <FieldError errors={err("closesAt")} />
        </Field>
        <Field data-invalid={invalid("durationMinutes")}>
          <FieldLabel htmlFor="quiz-duration">Durasi (menit)</FieldLabel>
          <Input
            id="quiz-duration"
            type="number"
            inputMode="numeric"
            min={5}
            max={300}
            value={duration}
            disabled={locked}
            aria-invalid={invalid("durationMinutes")}
            onChange={(e) => setDuration(e.target.value)}
          />
          <FieldDescription>Dihitung sejak mahasiswa menekan “Mulai”.</FieldDescription>
          <FieldError errors={err("durationMinutes")} />
        </Field>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3 text-[14px]">
          <Switch id="quiz-shuffle" checked={shuffle} onCheckedChange={setShuffle} disabled={locked} />
          <label htmlFor="quiz-shuffle">Acak urutan soal untuk tiap mahasiswa</label>
        </div>
        <div className="flex items-center gap-3 text-[14px]">
          <Switch id="quiz-score" checked={showScore} onCheckedChange={setShowScore} />
          <label htmlFor="quiz-score">
            Tampilkan nilai ke mahasiswa setelah dikumpulkan (dan esai dinilai)
          </label>
        </div>
      </div>

      {formError && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {!initial && (
          <Button type="button" variant="ghost" disabled={pending} onClick={() => router.back()}>
            Batal
          </Button>
        )}
        <Button type="submit" loading={pending}>
          {initial ? "Simpan pengaturan" : "Buat kuis"}
        </Button>
      </div>
    </form>
  );
}

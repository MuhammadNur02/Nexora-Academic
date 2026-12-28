"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import { createAssignmentAction, updateAssignmentAction } from "../assignment-actions";
import { ASSIGNMENT_EXTENSIONS, toWibInput } from "../assignment-rules";

type Initial = {
  id: string;
  title: string;
  instructions: string;
  due_at: string;
  meeting_number: number | null;
  max_score: number;
  weight: number;
  allowed_extensions: string[];
  max_file_mb: number;
  allow_late: boolean;
  is_published: boolean;
};

type Errors = Record<string, string[] | undefined>;

/** FR-TGS-01 — buat / ubah tugas. Tenggat diisi dalam WIB. */
export function AssignmentForm({ classId, initial }: { classId: string; initial?: Initial }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [dueAt, setDueAt] = useState(initial ? toWibInput(initial.due_at) : "");
  const [meeting, setMeeting] = useState(initial?.meeting_number ? String(initial.meeting_number) : "");
  const [maxScore, setMaxScore] = useState(String(initial?.max_score ?? 100));
  const [weight, setWeight] = useState(String(initial?.weight ?? 1));
  const [exts, setExts] = useState<string[]>(initial?.allowed_extensions ?? ["pdf", "docx"]);
  const [maxFileMb, setMaxFileMb] = useState(String(initial?.max_file_mb ?? 10));
  const [allowLate, setAllowLate] = useState(initial?.allow_late ?? true);
  const [published, setPublished] = useState(initial?.is_published ?? true);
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
            title,
            instructions,
            dueAt,
            meeting: meeting ? Number(meeting) : null,
            maxScore,
            weight,
            allowedExtensions: exts,
            maxFileMb,
            allowLate,
            isPublished: published,
          };
          const r = initial
            ? await updateAssignmentAction({ ...payload, id: initial.id })
            : await createAssignmentAction(payload);
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            if (!r.fieldErrors) setFormError(r.error);
            return;
          }
          setErrors({});
          toast.success(
            initial ? "Tugas diperbarui" : published ? "Tugas dipublikasikan" : "Tugas disimpan sebagai draf",
          );
          router.push(`/dosen/kelas/${classId}/tugas/${r.data.id}`);
        });
      }}
    >
      <Field data-invalid={invalid("title")}>
        <FieldLabel htmlFor="asg-title">Judul tugas</FieldLabel>
        <Input
          id="asg-title"
          value={title}
          maxLength={200}
          aria-invalid={invalid("title")}
          onChange={(e) => setTitle(e.target.value)}
        />
        <FieldError errors={err("title")} />
      </Field>

      <Field data-invalid={invalid("instructions")}>
        <FieldLabel htmlFor="asg-instructions">Instruksi</FieldLabel>
        <MarkdownEditor
          id="asg-instructions"
          value={instructions}
          onChange={setInstructions}
          rows={10}
          maxLength={20_000}
          invalid={Boolean(errors.instructions)}
        />
        <FieldError errors={err("instructions")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field data-invalid={invalid("dueAt")} className="sm:col-span-2">
          <FieldLabel htmlFor="asg-due">Tenggat (WIB)</FieldLabel>
          <Input
            id="asg-due"
            type="datetime-local"
            value={dueAt}
            aria-invalid={invalid("dueAt")}
            onChange={(e) => setDueAt(e.target.value)}
          />
          <FieldError errors={err("dueAt")} />
        </Field>
        <Field data-invalid={invalid("meeting")}>
          <FieldLabel htmlFor="asg-meeting">Pertemuan (opsional)</FieldLabel>
          <Input
            id="asg-meeting"
            type="number"
            inputMode="numeric"
            min={1}
            max={16}
            value={meeting}
            onChange={(e) => setMeeting(e.target.value)}
          />
          <FieldError errors={err("meeting")} />
        </Field>
        <Field data-invalid={invalid("maxScore")}>
          <FieldLabel htmlFor="asg-max">Skor maksimal</FieldLabel>
          <Input
            id="asg-max"
            type="number"
            inputMode="decimal"
            min={1}
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
          />
          <FieldError errors={err("maxScore")} />
        </Field>
        <Field data-invalid={invalid("weight")}>
          <FieldLabel htmlFor="asg-weight">Bobot relatif</FieldLabel>
          <Input
            id="asg-weight"
            type="number"
            inputMode="decimal"
            min={0.1}
            step="any"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <FieldDescription>Dibanding tugas lain di kelas ini.</FieldDescription>
          <FieldError errors={err("weight")} />
        </Field>
        <Field data-invalid={invalid("maxFileMb")}>
          <FieldLabel htmlFor="asg-size">Ukuran file maks. (MB)</FieldLabel>
          <Input
            id="asg-size"
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            value={maxFileMb}
            onChange={(e) => setMaxFileMb(e.target.value)}
          />
          <FieldError errors={err("maxFileMb")} />
        </Field>
      </div>

      <fieldset className="space-y-2" aria-invalid={invalid("allowedExtensions")}>
        <legend className="text-[14px] font-medium">Tipe file yang diterima</legend>
        <div className="flex flex-wrap gap-4">
          {ASSIGNMENT_EXTENSIONS.map((ext) => (
            <label key={ext} className="flex items-center gap-2 text-[14px]">
              <Checkbox
                checked={exts.includes(ext)}
                onCheckedChange={(c) =>
                  setExts((cur) => (c === true ? [...cur, ext] : cur.filter((x) => x !== ext)))
                }
              />
              {ext.toUpperCase()}
            </label>
          ))}
        </div>
        {errors.allowedExtensions && (
          <p role="alert" className="text-[13px] text-destructive">
            {errors.allowedExtensions[0]}
          </p>
        )}
      </fieldset>

      <div className="space-y-3">
        <div className="flex items-center gap-3 text-[14px]">
          <Switch id="asg-late" checked={allowLate} onCheckedChange={setAllowLate} />
          <label htmlFor="asg-late">Terima pengumpulan terlambat (ditandai “Terlambat”)</label>
        </div>
        <div className="flex items-center gap-3 text-[14px]">
          <Switch id="asg-published" checked={published} onCheckedChange={setPublished} />
          <label htmlFor="asg-published">
            Publikasikan ke mahasiswa {published ? "(peserta mendapat notifikasi)" : "(simpan sebagai draf)"}
          </label>
        </div>
      </div>

      {formError && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={() => router.back()}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          {initial ? "Simpan perubahan" : "Buat tugas"}
        </Button>
      </div>
    </form>
  );
}

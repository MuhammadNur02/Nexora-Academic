"use client";

import { RiAddLine } from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { createThreadAction } from "../actions";

type Errors = Record<string, string[] | undefined>;

/** Form topik diskusi baru (dibuka dari tombol). */
export function NewThreadForm({ classId, basePath }: { classId: string; basePath: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [meeting, setMeeting] = useState("none");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();

  if (!open)
    return (
      <Button onClick={() => setOpen(true)}>
        <RiAddLine aria-hidden />
        Mulai diskusi
      </Button>
    );

  return (
    <form
      noValidate
      className="w-full space-y-4 rounded-3xl border border-brand/40 bg-card p-5 shadow-card md:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await createThreadAction({
            classId,
            title,
            body,
            meetingNumber: meeting === "none" ? null : Number(meeting),
          });
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            if (!r.fieldErrors) toast.error(r.error);
            return;
          }
          toast.success("Diskusi dimulai");
          router.push(`${basePath}/${r.data.id}`);
        });
      }}
    >
      <h2 className="text-[17px] font-semibold">Diskusi baru</h2>
      <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
        <Field data-invalid={Boolean(errors.title) || undefined}>
          <FieldLabel htmlFor="thread-title">Judul</FieldLabel>
          <Input
            id="thread-title"
            value={title}
            maxLength={200}
            placeholder="Mis. Bedanya SCORM dan xAPI?"
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={Boolean(errors.title) || undefined}
          />
          <FieldError errors={errors.title?.map((message) => ({ message }))} />
        </Field>
        <Field>
          <FieldLabel htmlFor="thread-meeting">Pertemuan (opsional)</FieldLabel>
          <Select value={meeting} onValueChange={setMeeting}>
            <SelectTrigger id="thread-meeting" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Umum</SelectItem>
              {Array.from({ length: 16 }, (_, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>
                  Pertemuan {i + 1}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field data-invalid={Boolean(errors.body) || undefined}>
        <FieldLabel htmlFor="thread-body">Isi</FieldLabel>
        <MarkdownEditor
          id="thread-body"
          value={body}
          onChange={setBody}
          rows={5}
          maxLength={5000}
          invalid={Boolean(errors.body)}
        />
        <FieldError errors={errors.body?.map((message) => ({ message }))} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setOpen(false)}>
          Batal
        </Button>
        <Button type="submit" loading={pending}>
          Kirim diskusi
        </Button>
      </div>
    </form>
  );
}

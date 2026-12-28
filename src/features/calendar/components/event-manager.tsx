"use client";

import { RiAddLine, RiDeleteBinLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { createEventAction, deleteEventAction } from "../actions";
import { type CalendarCategory, categoryLabel } from "../rules";

type Errors = Record<string, string[] | undefined>;

/** Admin: tambah acara kalender akademik. */
export function EventForm({ defaultDate }: { defaultDate: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CalendarCategory>("akademik");
  const [startsOn, setStartsOn] = useState(defaultDate);
  const [endsOn, setEndsOn] = useState(defaultDate);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const err = (k: string) => errors[k]?.map((message) => ({ message }));

  return (
    <form
      noValidate
      className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await createEventAction({ title, description, category, startsOn, endsOn });
          if (!r.ok) {
            setErrors(r.fieldErrors ?? {});
            if (!r.fieldErrors) toast.error(r.error);
            return;
          }
          setErrors({});
          setTitle("");
          setDescription("");
          toast.success("Acara ditambahkan ke kalender");
        });
      }}
    >
      <h2 className="text-[17px] font-semibold">Tambah acara</h2>
      <Field data-invalid={Boolean(errors.title) || undefined}>
        <FieldLabel htmlFor="ev-title">Judul</FieldLabel>
        <Input id="ev-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
        <FieldError errors={err("title")} />
      </Field>
      <Field>
        <FieldLabel htmlFor="ev-cat">Kategori</FieldLabel>
        <Select value={category} onValueChange={(v) => setCategory(v as CalendarCategory)}>
          <SelectTrigger id="ev-cat" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(categoryLabel) as CalendarCategory[]).map((k) => (
              <SelectItem key={k} value={k}>
                {categoryLabel[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field data-invalid={Boolean(errors.startsOn) || undefined}>
          <FieldLabel htmlFor="ev-start">Mulai</FieldLabel>
          <Input id="ev-start" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
          <FieldError errors={err("startsOn")} />
        </Field>
        <Field data-invalid={Boolean(errors.endsOn) || undefined}>
          <FieldLabel htmlFor="ev-end">Selesai</FieldLabel>
          <Input
            id="ev-end"
            type="date"
            value={endsOn}
            min={startsOn}
            onChange={(e) => setEndsOn(e.target.value)}
          />
          <FieldError errors={err("endsOn")} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="ev-desc">Keterangan (opsional)</FieldLabel>
        <Textarea
          id="ev-desc"
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={pending} className="w-full">
        <RiAddLine aria-hidden />
        Simpan acara
      </Button>
    </form>
  );
}

export function DeleteEventButton({ id, title }: { id: string; title: string }) {
  return (
    <ConfirmAction
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Hapus acara ${title}`}>
          <RiDeleteBinLine aria-hidden />
        </Button>
      }
      title="Hapus acara ini?"
      description={`"${title}" akan dihapus dari kalender akademik.`}
      confirmLabel="Hapus"
      successMessage="Acara dihapus"
      onConfirm={() => deleteEventAction({ id })}
    />
  );
}

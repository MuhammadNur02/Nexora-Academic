"use client";

import { cn } from "cn";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { updateWeightsAction } from "../actions";

type Weights = { assignment: number; mid: number; final: number; attendance: number };

const FIELDS: { key: keyof Weights; label: string }[] = [
  { key: "assignment", label: "Tugas" },
  { key: "mid", label: "UTS" },
  { key: "final", label: "UAS" },
  { key: "attendance", label: "Kehadiran" },
];

/** FR-KLS-05 — bobot komponen nilai; total wajib 100% (zod + CHECK di DB). */
export function WeightsForm({
  classId,
  initial,
  locked,
}: {
  classId: string;
  initial: Weights;
  locked: boolean;
}) {
  const [values, setValues] = useState<Record<keyof Weights, string>>({
    assignment: String(initial.assignment),
    mid: String(initial.mid),
    final: String(initial.final),
    attendance: String(initial.attendance),
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const total = FIELDS.reduce((s, f) => s + (Number(values[f.key]) || 0), 0);
  const valid = Math.round(total * 100) === 10_000;

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const r = await updateWeightsAction({
            classId,
            assignment: Number(values.assignment),
            mid: Number(values.mid),
            final: Number(values.final),
            attendance: Number(values.attendance),
          });
          if (!r.ok) {
            setError(Object.values(r.fieldErrors ?? {})[0]?.[0] ?? r.error);
            return;
          }
          toast.success("Bobot disimpan · nilai akhir dihitung ulang");
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FIELDS.map((f) => (
          <Field key={f.key}>
            <FieldLabel htmlFor={`w-${f.key}`}>{f.label} (%)</FieldLabel>
            <Input
              id={`w-${f.key}`}
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="any"
              disabled={locked}
              value={values[f.key]}
              onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
            />
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          aria-live="polite"
          className={cn("text-[14px] font-medium", valid ? "text-success" : "text-destructive")}
        >
          Total: {total.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%{!valid && " — harus 100%"}
        </p>
        <Button type="submit" loading={pending} disabled={locked || !valid}>
          Simpan bobot
        </Button>
      </div>
      {locked && (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-[13px] text-muted-foreground">
          Semua nilai kelas sudah difinalisasi — bobot tidak dapat diubah lagi.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

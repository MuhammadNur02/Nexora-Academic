"use client";

import { RiFileShield2Line, RiSendPlaneLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/format";

import { requestTranscriptAction } from "../actions";
import { ACTIVE_STATUSES, LEGALIZATION_STATUS, MAX_ACTIVE_REQUESTS } from "../constants";
import type { MyTranscriptRequest } from "../queries";
import { LegalizationStatusPill } from "./status-pill";

type Errors = Record<string, string[] | undefined>;

/** Pengajuan legalisir transkrip ke BAAK + riwayat status (notifikasi dikirim saat status berubah). */
export function TranscriptRequestPanel({ requests }: { requests: MyTranscriptRequest[] }) {
  const [copies, setCopies] = useState("2");
  const [purpose, setPurpose] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const active = requests.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;
  const full = active >= MAX_ACTIVE_REQUESTS;

  function submit() {
    startTransition(async () => {
      const r = await requestTranscriptAction({ copies, purpose });
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        if (!r.fieldErrors) toast.error(r.error);
        return;
      }
      setErrors({});
      setPurpose("");
      toast.success("Permohonan legalisir dikirim ke BAAK");
    });
  }

  return (
    <section
      aria-labelledby="legalisir-title"
      className="grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-card lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-gold"
          >
            <RiFileShield2Line size={18} />
          </span>
          <div className="space-y-1">
            <h2 id="legalisir-title" className="font-display text-[18px] font-semibold">
              Legalisir Transkrip
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Ajukan salinan transkrip bertanda tangan & stempel BAAK. Anda mendapat notifikasi saat siap
              diambil.
            </p>
          </div>
        </div>
        <form
          noValidate
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
            <Field data-invalid={Boolean(errors.copies) || undefined}>
              <FieldLabel htmlFor="leg-copies">Jumlah lembar</FieldLabel>
              <Input
                id="leg-copies"
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                value={copies}
                onChange={(e) => setCopies(e.target.value)}
                aria-invalid={Boolean(errors.copies) || undefined}
              />
              <FieldError errors={errors.copies?.map((message) => ({ message }))} />
            </Field>
            <Field data-invalid={Boolean(errors.purpose) || undefined}>
              <FieldLabel htmlFor="leg-purpose">Keperluan</FieldLabel>
              <Input
                id="leg-purpose"
                placeholder="Mis. lamaran magang, beasiswa"
                maxLength={200}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                aria-invalid={Boolean(errors.purpose) || undefined}
              />
              <FieldError errors={errors.purpose?.map((message) => ({ message }))} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-muted-foreground">
              {full
                ? `Sudah ada ${MAX_ACTIVE_REQUESTS} permohonan berjalan. Tunggu salah satunya selesai.`
                : `Maksimal ${MAX_ACTIVE_REQUESTS} permohonan berjalan sekaligus.`}
            </p>
            <Button type="submit" loading={pending} disabled={full} className="rounded-full">
              <RiSendPlaneLine aria-hidden />
              Ajukan legalisir
            </Button>
          </div>
        </form>
      </div>

      <div className="min-w-0">
        <h3 className="pb-2 text-[13px] font-semibold text-muted-foreground">Riwayat permohonan</h3>
        {requests.length === 0 ? (
          <p className="rounded-2xl bg-surface-muted px-4 py-6 text-center text-[13px] text-muted-foreground">
            Belum ada permohonan legalisir.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {requests.map((r) => (
              <li key={r.id} className="flex items-start gap-3 py-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate text-[14px] font-medium">
                    {r.copies} lembar · {r.purpose}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    Diajukan {formatDateTime(r.created_at)}
                    {r.status !== "diajukan" && ` · diperbarui ${formatDateTime(r.updated_at)}`}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {r.admin_note ? `Catatan BAAK: ${r.admin_note}` : LEGALIZATION_STATUS[r.status].hint}
                  </p>
                </div>
                <LegalizationStatusPill status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

"use client";

import { RiFileShield2Line } from "@remixicon/react";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { LEGALIZATION_STATUS, LEGALIZATION_STATUSES, LegalizationStatusPill } from "@/features/legalization";
import { processTranscriptRequestAction } from "@/features/legalization/actions";
import type { AdminTranscriptRequest } from "@/features/legalization/queries";
import { formatDateTime } from "@/lib/format";

import { FormDialog, saved, SelectField, tableCls, useAdminForm } from "./form-kit";

/** Antrean legalisir transkrip untuk BAAK: ubah status + catatan; mahasiswa dinotifikasi otomatis. */
export function LegalizationManager({
  rows,
  emptyTitle,
}: {
  rows: AdminTranscriptRequest[];
  emptyTitle: string;
}) {
  const [editing, setEditing] = useState<AdminTranscriptRequest | null>(null);
  if (rows.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState icon={RiFileShield2Line} title={emptyTitle} />
      </div>
    );
  }
  return (
    <>
      <div className={tableCls.wrap}>
        <table className={tableCls.table}>
          <caption className="sr-only">Permohonan legalisir transkrip</caption>
          <thead className={tableCls.head}>
            <tr>
              <th scope="col" className={tableCls.th}>
                Mahasiswa
              </th>
              <th scope="col" className={tableCls.th}>
                Keperluan
              </th>
              <th scope="col" className={tableCls.th}>
                Diajukan
              </th>
              <th scope="col" className={tableCls.th}>
                Status
              </th>
              <th scope="col" className={tableCls.th}>
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={tableCls.row}>
                <td className={tableCls.td}>
                  <p id={`leg-${r.id}`} className="font-medium">
                    {r.student.name}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {[r.student.nim, r.student.program, r.student.semester && `Smt ${r.student.semester}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className={`${tableCls.td} max-w-[280px]`}>
                  <p className="truncate">{r.purpose}</p>
                  <p className="text-[12px] text-muted-foreground tabular-nums">{r.copies} lembar</p>
                </td>
                <td
                  className={`${tableCls.td} text-[13px] whitespace-nowrap text-muted-foreground tabular-nums`}
                >
                  {formatDateTime(r.createdAt)}
                </td>
                <td className={tableCls.td}>
                  <LegalizationStatusPill status={r.status} />
                  {(r.processedBy || r.adminNote) && (
                    <p className="mt-1 max-w-[220px] truncate text-[12px] text-muted-foreground">
                      {[r.processedBy, r.adminNote].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </td>
                <td className={`${tableCls.td} text-right`}>
                  <Button
                    size="sm"
                    variant={r.status === "diajukan" ? "default" : "secondary"}
                    aria-describedby={`leg-${r.id}`}
                    onClick={() => setEditing(r)}
                  >
                    {r.status === "diajukan" ? "Proses" : "Ubah status"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <ProcessForm key={editing.id} row={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

const NEXT_STATUS = {
  diajukan: "diproses",
  diproses: "siap",
  siap: "selesai",
  selesai: "selesai",
  ditolak: "ditolak",
} as const;

function ProcessForm({ row, onClose }: { row: AdminTranscriptRequest; onClose: () => void }) {
  const f = useAdminForm();
  const [status, setStatus] = useState<(typeof LEGALIZATION_STATUSES)[number]>(NEXT_STATUS[row.status]);
  const [note, setNote] = useState(row.adminNote ?? "");
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Proses legalisir"
      description={`${row.student.name} · ${row.copies} lembar · ${row.purpose}`}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => processTranscriptRequestAction({ id: row.id, status, adminNote: note }),
          () => {
            saved("Status legalisir diperbarui");
            onClose();
          },
        )
      }
    >
      <SelectField
        id="leg-status"
        label="Status"
        value={status}
        onChange={(e) => setStatus(e.target.value as typeof status)}
        options={LEGALIZATION_STATUSES.map((s) => ({
          value: s,
          label: `${LEGALIZATION_STATUS[s].label} — ${LEGALIZATION_STATUS[s].hint}`,
        }))}
        error={f.errors.status}
      />
      <Field data-invalid={Boolean(f.errors.adminNote) || undefined}>
        <FieldLabel htmlFor="leg-note">
          Catatan untuk mahasiswa {status === "ditolak" ? "(wajib)" : "(opsional)"}
        </FieldLabel>
        <Textarea
          id="leg-note"
          rows={3}
          maxLength={500}
          placeholder={status === "siap" ? "Mis. Ambil di loket BAAK lantai 1, Senin–Jumat 08.00–15.00" : ""}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={Boolean(f.errors.adminNote) || undefined}
        />
        <FieldError errors={f.errors.adminNote?.map((message) => ({ message }))} />
      </Field>
      <p className="text-[12px] text-muted-foreground">
        Mahasiswa menerima notifikasi setiap kali status berubah.
      </p>
    </FormDialog>
  );
}

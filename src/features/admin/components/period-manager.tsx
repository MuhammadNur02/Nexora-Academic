"use client";

import { RiAddLine, RiCheckboxCircleLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { toWibInput } from "@/features/teaching/assignment-rules";
import { formatDate, formatDateTime } from "@/lib/format";

import { activatePeriodAction, deletePeriodAction, savePeriodAction } from "../actions";
import type { AdminPeriod } from "../queries";
import { FormDialog, RowActions, SelectField, tableCls, TextField, useAdminForm } from "./form-kit";

const SEMESTERS = [
  { value: "ganjil", label: "Ganjil" },
  { value: "genap", label: "Genap" },
  { value: "pendek", label: "Pendek" },
];

/** FR-ADM-01 — periode akademik + jadwal masa KRS + set aktif. */
export function PeriodManager({ periods }: { periods: AdminPeriod[] }) {
  const [editing, setEditing] = useState<AdminPeriod | "new" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <RiAddLine aria-hidden />
          Tambah periode
        </Button>
      </div>
      <div className={tableCls.wrap}>
        <table className={`${tableCls.table} min-w-[820px]`}>
          <caption className="sr-only">Periode akademik</caption>
          <thead className={tableCls.head}>
            <tr>
              <th scope="col" className={tableCls.th}>
                Periode
              </th>
              <th scope="col" className={tableCls.th}>
                Perkuliahan
              </th>
              <th scope="col" className={tableCls.th}>
                Masa KRS
              </th>
              <th scope="col" className={`${tableCls.th} text-right`}>
                Kelas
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
            {periods.map((p) => (
              <tr key={p.id} className={tableCls.row}>
                <td className={tableCls.td}>
                  <p className="font-medium">{p.name}</p>
                  <p className="font-mono text-[12px] text-muted-foreground">{p.code}</p>
                </td>
                <td className={`${tableCls.td} text-[13px]`}>
                  {formatDate(p.start_date)} – {formatDate(p.end_date)}
                </td>
                <td className={`${tableCls.td} text-[13px]`}>
                  {formatDateTime(p.krs_open_at)}
                  <br />
                  <span className="text-muted-foreground">s.d. {formatDateTime(p.krs_close_at)}</span>
                </td>
                <td className={`${tableCls.td} text-right tabular-nums`}>{p.classes}</td>
                <td className={tableCls.td}>
                  {p.is_active ? (
                    <Pill tone="success" icon={RiCheckboxCircleLine} label="Aktif" />
                  ) : (
                    <ActivateButton period={p} />
                  )}
                </td>
                <td className={tableCls.td}>
                  <RowActions
                    name={p.name}
                    onEdit={() => setEditing(p)}
                    onDelete={
                      p.is_active || p.classes > 0 ? undefined : () => deletePeriodAction({ id: p.id })
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing !== null && (
        <PeriodForm
          key={editing === "new" ? "new" : editing.id}
          period={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ActivateButton({ period }: { period: AdminPeriod }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="secondary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await activatePeriodAction({ id: period.id });
          if (!r.ok) toast.error(r.error);
          else toast.success(`${period.name} kini aktif`);
        })
      }
    >
      Jadikan aktif
      <span className="sr-only"> {period.name}</span>
    </Button>
  );
}

function PeriodForm({ period, onClose }: { period: AdminPeriod | null; onClose: () => void }) {
  const f = useAdminForm();
  const [v, setV] = useState({
    code: period?.code ?? "",
    academicYear: period?.academic_year ?? "",
    semester: period?.semester ?? "ganjil",
    name: period?.name ?? "",
    startDate: period?.start_date ?? "",
    endDate: period?.end_date ?? "",
    krsOpenAt: period ? toWibInput(period.krs_open_at) : "",
    krsCloseAt: period ? toWibInput(period.krs_close_at) : "",
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={period ? "Ubah periode" : "Periode baru"}
      description="Masa KRS dalam WIB. Mahasiswa hanya bisa mengubah KRS di antara pembukaan dan penutupan."
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => savePeriodAction({ ...v, id: period?.id }),
          () => {
            toast.success("Periode disimpan");
            onClose();
          },
        )
      }
      wide
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id="p-code"
          label="Kode"
          placeholder="20262"
          value={v.code}
          onChange={set("code")}
          error={f.errors.code}
        />
        <TextField
          id="p-year"
          label="Tahun akademik"
          placeholder="2026/2027"
          value={v.academicYear}
          onChange={set("academicYear")}
          error={f.errors.academicYear}
        />
        <SelectField
          id="p-sem"
          label="Semester"
          options={SEMESTERS}
          value={v.semester}
          onChange={set("semester")}
        />
      </div>
      <TextField
        id="p-name"
        label="Nama"
        placeholder="Semester Genap 2026/2027"
        value={v.name}
        onChange={set("name")}
        error={f.errors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="p-start"
          label="Mulai kuliah"
          type="date"
          value={v.startDate}
          onChange={set("startDate")}
          error={f.errors.startDate}
        />
        <TextField
          id="p-end"
          label="Selesai kuliah"
          type="date"
          value={v.endDate}
          onChange={set("endDate")}
          error={f.errors.endDate}
        />
        <TextField
          id="p-krs-open"
          label="KRS dibuka (WIB)"
          type="datetime-local"
          value={v.krsOpenAt}
          onChange={set("krsOpenAt")}
          error={f.errors.krsOpenAt}
        />
        <TextField
          id="p-krs-close"
          label="KRS ditutup (WIB)"
          type="datetime-local"
          value={v.krsCloseAt}
          onChange={set("krsCloseAt")}
          error={f.errors.krsCloseAt}
        />
      </div>
    </FormDialog>
  );
}

"use client";

import { RiAddLine, RiPresentationLine } from "@remixicon/react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/format";
import { DAYS, dayLabel } from "@/lib/schedule";

import { deleteClassAction, saveClassAction } from "../actions";
import type { AdminClass, AdminCourse, LecturerOption } from "../queries";
import { FormDialog, RowActions, SelectField, tableCls, TextField, useAdminForm } from "./form-kit";

type Props = { periodId: string; classes: AdminClass[]; courses: AdminCourse[]; lecturers: LecturerOption[] };

/** FR-ADM-02 — penawaran kelas per periode; bentrok ruang/dosen ditolak trigger DB (pesan jelas). */
export function ClassManager({ periodId, classes, courses, lecturers }: Props) {
  const [editing, setEditing] = useState<AdminClass | "new" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <RiAddLine aria-hidden />
          Tambah kelas
        </Button>
      </div>
      {classes.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState icon={RiPresentationLine} title="Belum ada kelas ditawarkan pada periode ini" />
        </div>
      ) : (
        <div className={tableCls.wrap}>
          <table className={`${tableCls.table} min-w-[860px]`}>
            <caption className="sr-only">Penawaran kelas</caption>
            <thead className={tableCls.head}>
              <tr>
                <th scope="col" className={tableCls.th}>
                  Mata kuliah
                </th>
                <th scope="col" className={tableCls.th}>
                  Jadwal
                </th>
                <th scope="col" className={tableCls.th}>
                  Ruang
                </th>
                <th scope="col" className={tableCls.th}>
                  Pengampu
                </th>
                <th scope="col" className={`${tableCls.th} text-right`}>
                  Peserta
                </th>
                <th scope="col" className={tableCls.th}>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {classes.map((c) => {
                const label = `${c.courses?.code ?? ""} kelas ${c.class_name}`;
                return (
                  <tr key={c.id} className={tableCls.row}>
                    <td className={tableCls.td}>
                      <p className="font-medium">{c.courses?.name}</p>
                      <p className="font-mono text-[12px] text-muted-foreground">
                        {c.courses?.code} · Kelas {c.class_name} · {c.courses?.credits} SKS
                      </p>
                    </td>
                    <td className={`${tableCls.td} text-[13px]`}>
                      {dayLabel[c.day]}, {formatClock(c.start_time)}–{formatClock(c.end_time)}
                    </td>
                    <td className={`${tableCls.td} text-[13px]`}>{c.room}</td>
                    <td className={`${tableCls.td} text-[13px]`}>{c.lecturer?.full_name}</td>
                    <td className={`${tableCls.td} text-right tabular-nums`}>
                      {c.students}/{c.capacity}
                    </td>
                    <td className={tableCls.td}>
                      <RowActions
                        name={label}
                        onEdit={() => setEditing(c)}
                        onDelete={c.students ? undefined : () => deleteClassAction({ id: c.id })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing !== null && (
        <ClassForm
          key={editing === "new" ? "new" : editing.id}
          periodId={periodId}
          item={editing === "new" ? null : editing}
          courses={courses}
          lecturers={lecturers}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ClassForm({
  periodId,
  item,
  courses,
  lecturers,
  onClose,
}: {
  periodId: string;
  item: AdminClass | null;
  courses: AdminCourse[];
  lecturers: LecturerOption[];
  onClose: () => void;
}) {
  const f = useAdminForm();
  const [v, setV] = useState({
    courseId: item?.course_id ?? courses[0]?.id ?? "",
    lecturerId: item?.lecturer_id ?? "",
    className: item?.class_name ?? "A",
    day: item?.day ?? "senin",
    startTime: item ? item.start_time.slice(0, 5) : "08:00",
    endTime: item ? item.end_time.slice(0, 5) : "10:30",
    room: item?.room ?? "",
    capacity: String(item?.capacity ?? 40),
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <FormDialog
      open
      wide
      onOpenChange={(o) => !o && onClose()}
      title={item ? "Ubah penawaran kelas" : "Kelas baru"}
      description="Bentrok ruang atau dosen pada hari & jam yang sama otomatis ditolak."
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => saveClassAction({ ...v, id: item?.id, periodId }),
          () => {
            toast.success("Kelas disimpan");
            onClose();
          },
        )
      }
    >
      <SelectField
        id="k-course"
        label="Mata kuliah"
        options={courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name} (${c.credits} SKS)` }))}
        value={v.courseId}
        onChange={set("courseId")}
        error={f.errors.courseId}
      />
      <SelectField
        id="k-lecturer"
        label="Dosen pengampu"
        placeholder="Pilih dosen"
        options={lecturers.map((l) => ({ value: l.id, label: l.full_name }))}
        value={v.lecturerId}
        onChange={set("lecturerId")}
        error={f.errors.lecturerId}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <TextField
          id="k-name"
          label="Kelas"
          value={v.className}
          onChange={set("className")}
          error={f.errors.className}
        />
        <SelectField
          id="k-day"
          label="Hari"
          options={DAYS.map((d) => ({ value: d, label: dayLabel[d] }))}
          value={v.day}
          onChange={set("day")}
        />
        <TextField
          id="k-start"
          label="Mulai"
          type="time"
          value={v.startTime}
          onChange={set("startTime")}
          error={f.errors.startTime}
        />
        <TextField
          id="k-end"
          label="Selesai"
          type="time"
          value={v.endTime}
          onChange={set("endTime")}
          error={f.errors.endTime}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <TextField id="k-room" label="Ruang" value={v.room} onChange={set("room")} error={f.errors.room} />
        <TextField
          id="k-cap"
          label="Kapasitas"
          type="number"
          min={1}
          value={v.capacity}
          onChange={set("capacity")}
          error={f.errors.capacity}
        />
      </div>
    </FormDialog>
  );
}

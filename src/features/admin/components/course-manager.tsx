"use client";

import { RiAddLine, RiStackLine } from "@remixicon/react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { deleteCourseAction, saveCourseAction } from "../actions";
import type { AdminCourse, ProgramOption } from "../queries";
import { syllabusToText } from "../schemas";
import { FormDialog, RowActions, SelectField, tableCls, TextField, useAdminForm } from "./form-kit";

/** FR-ADM-02 — mata kuliah + silabus 16 pertemuan. */
export function CourseManager({
  courses,
  programs,
  programId,
}: {
  courses: AdminCourse[];
  programs: ProgramOption[];
  programId: string | null;
}) {
  const [editing, setEditing] = useState<AdminCourse | "new" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")} disabled={programs.length === 0}>
          <RiAddLine aria-hidden />
          Tambah mata kuliah
        </Button>
      </div>
      {courses.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState icon={RiStackLine} title="Belum ada mata kuliah" />
        </div>
      ) : (
        <div className={tableCls.wrap}>
          <table className={`${tableCls.table} min-w-[720px]`}>
            <caption className="sr-only">Mata kuliah</caption>
            <thead className={tableCls.head}>
              <tr>
                <th scope="col" className={tableCls.th}>
                  Kode
                </th>
                <th scope="col" className={tableCls.th}>
                  Mata kuliah
                </th>
                <th scope="col" className={`${tableCls.th} text-right`}>
                  SKS
                </th>
                <th scope="col" className={`${tableCls.th} text-right`}>
                  Smt
                </th>
                <th scope="col" className={tableCls.th}>
                  Silabus
                </th>
                <th scope="col" className={tableCls.th}>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id} className={tableCls.row}>
                  <td className={`${tableCls.td} font-mono text-[13px]`}>{c.code}</td>
                  <td className={tableCls.td}>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-[12px] text-muted-foreground">{c.study_programs?.code}</p>
                  </td>
                  <td className={`${tableCls.td} text-right tabular-nums`}>{c.credits}</td>
                  <td className={`${tableCls.td} text-right tabular-nums`}>
                    {c.recommended_semester ?? "—"}
                  </td>
                  <td className={`${tableCls.td} text-[13px] text-muted-foreground`}>
                    {c.syllabus.length}/16 topik
                  </td>
                  <td className={tableCls.td}>
                    <RowActions
                      name={c.name}
                      onEdit={() => setEditing(c)}
                      onDelete={() => deleteCourseAction({ id: c.id })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing !== null && (
        <CourseForm
          key={editing === "new" ? "new" : editing.id}
          course={editing === "new" ? null : editing}
          programs={programs}
          defaultProgram={programId ?? programs[0]?.id ?? ""}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function CourseForm({
  course,
  programs,
  defaultProgram,
  onClose,
}: {
  course: AdminCourse | null;
  programs: ProgramOption[];
  defaultProgram: string;
  onClose: () => void;
}) {
  const f = useAdminForm();
  const [v, setV] = useState({
    studyProgramId: course?.study_program_id ?? defaultProgram,
    code: course?.code ?? "",
    name: course?.name ?? "",
    credits: String(course?.credits ?? 3),
    recommendedSemester: course?.recommended_semester ? String(course.recommended_semester) : "",
    description: course?.description ?? "",
    syllabusText: course ? syllabusToText(course.syllabus) : "",
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  const lines = v.syllabusText.split(/\r?\n/).length;
  return (
    <FormDialog
      open
      wide
      onOpenChange={(o) => !o && onClose()}
      title={course ? "Ubah mata kuliah" : "Mata kuliah baru"}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () =>
            saveCourseAction({
              ...v,
              id: course?.id,
              recommendedSemester: v.recommendedSemester ? Number(v.recommendedSemester) : null,
              description: v.description || undefined,
            }),
          () => {
            toast.success("Mata kuliah disimpan");
            onClose();
          },
        )
      }
    >
      <SelectField
        id="c-prodi"
        label="Program studi"
        options={programs.map((p) => ({ value: p.id, label: `${p.code} · ${p.degree} ${p.name}` }))}
        value={v.studyProgramId}
        onChange={set("studyProgramId")}
        error={f.errors.studyProgramId}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id="c-code"
          label="Kode"
          placeholder="PIF505"
          value={v.code}
          onChange={set("code")}
          error={f.errors.code}
        />
        <TextField
          id="c-credits"
          label="SKS"
          type="number"
          min={1}
          max={6}
          value={v.credits}
          onChange={set("credits")}
          error={f.errors.credits}
        />
        <TextField
          id="c-sem"
          label="Semester anjuran"
          type="number"
          min={1}
          max={8}
          value={v.recommendedSemester}
          onChange={set("recommendedSemester")}
          error={f.errors.recommendedSemester}
        />
      </div>
      <TextField
        id="c-name"
        label="Nama mata kuliah"
        value={v.name}
        onChange={set("name")}
        error={f.errors.name}
      />
      <Field>
        <FieldLabel htmlFor="c-desc">Deskripsi</FieldLabel>
        <Textarea id="c-desc" rows={2} maxLength={2000} value={v.description} onChange={set("description")} />
      </Field>
      <Field>
        <FieldLabel htmlFor="c-syl">Silabus (satu topik per baris = pertemuan 1–16)</FieldLabel>
        <Textarea
          id="c-syl"
          rows={8}
          value={v.syllabusText}
          onChange={set("syllabusText")}
          className="font-mono text-[13px]"
        />
        <FieldDescription className={lines > 16 ? "text-destructive" : undefined}>
          {Math.min(lines, 16)}/16 baris{lines > 16 ? " — baris setelah ke-16 diabaikan" : ""}. Kosongkan
          baris untuk pertemuan tanpa topik.
        </FieldDescription>
      </Field>
    </FormDialog>
  );
}

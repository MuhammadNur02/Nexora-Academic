"use client";

import { RiAddLine, RiBuilding2Line } from "@remixicon/react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

import { deleteFacultyAction, deleteProgramAction, saveFacultyAction, saveProgramAction } from "../actions";
import type { AdminFaculty } from "../queries";
import { FormDialog, RowActions, SelectField, tableCls, TextField, useAdminForm } from "./form-kit";

type Program = AdminFaculty["study_programs"][number];
type Editing =
  | { kind: "faculty"; item: AdminFaculty | null }
  | { kind: "program"; item: Program | null; facultyId: string };

const DEGREES = ["D3", "D4", "S1", "S2"].map((d) => ({ value: d, label: d }));

/** FR-ADM-01 — fakultas & program studi. Hapus ditolak DB bila masih dipakai (FK restrict). */
export function ProgramManager({ faculties }: { faculties: AdminFaculty[] }) {
  const [editing, setEditing] = useState<Editing | null>(null);
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setEditing({ kind: "faculty", item: null })}>
          <RiAddLine aria-hidden />
          Tambah fakultas
        </Button>
      </div>
      {faculties.length === 0 && (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState icon={RiBuilding2Line} title="Belum ada fakultas" />
        </div>
      )}
      {faculties.map((f) => (
        <section key={f.id} aria-labelledby={`fak-${f.id}`} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`fak-${f.id}`} className="text-lg font-semibold">
              {f.name} <span className="font-mono text-[13px] text-muted-foreground">{f.code}</span>
            </h2>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditing({ kind: "program", item: null, facultyId: f.id })}
              >
                <RiAddLine aria-hidden />
                Prodi
                <span className="sr-only"> di {f.name}</span>
              </Button>
              <RiRowActionsFaculty faculty={f} onEdit={() => setEditing({ kind: "faculty", item: f })} />
            </div>
          </div>
          <div className={tableCls.wrap}>
            <table className={tableCls.table}>
              <caption className="sr-only">Program studi {f.name}</caption>
              <thead className={tableCls.head}>
                <tr>
                  <th scope="col" className={tableCls.th}>
                    Kode
                  </th>
                  <th scope="col" className={tableCls.th}>
                    Program studi
                  </th>
                  <th scope="col" className={tableCls.th}>
                    Jenjang
                  </th>
                  <th scope="col" className={`${tableCls.th} text-right`}>
                    Total SKS
                  </th>
                  <th scope="col" className={tableCls.th}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.study_programs.map((p) => (
                  <tr key={p.id} className={tableCls.row}>
                    <td className={`${tableCls.td} font-mono text-[13px]`}>{p.code}</td>
                    <td className={`${tableCls.td} font-medium`}>{p.name}</td>
                    <td className={tableCls.td}>{p.degree}</td>
                    <td className={`${tableCls.td} text-right tabular-nums`}>{p.total_credits}</td>
                    <td className={tableCls.td}>
                      <RowActions
                        name={p.name}
                        onEdit={() => setEditing({ kind: "program", item: p, facultyId: f.id })}
                        onDelete={() => deleteProgramAction({ id: p.id })}
                      />
                    </td>
                  </tr>
                ))}
                {f.study_programs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                      Belum ada program studi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {editing?.kind === "faculty" && (
        <FacultyForm
          key={editing.item?.id ?? "new"}
          faculty={editing.item}
          onClose={() => setEditing(null)}
        />
      )}
      {editing?.kind === "program" && (
        <ProgramForm
          key={editing.item?.id ?? "new"}
          program={editing.item}
          facultyId={editing.facultyId}
          faculties={faculties}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function RiRowActionsFaculty({ faculty, onEdit }: { faculty: AdminFaculty; onEdit: () => void }) {
  return (
    <RowActions
      name={faculty.name}
      onEdit={onEdit}
      onDelete={faculty.study_programs.length ? undefined : () => deleteFacultyAction({ id: faculty.id })}
    />
  );
}

function FacultyForm({ faculty, onClose }: { faculty: AdminFaculty | null; onClose: () => void }) {
  const f = useAdminForm();
  const [code, setCode] = useState(faculty?.code ?? "");
  const [name, setName] = useState(faculty?.name ?? "");
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={faculty ? "Ubah fakultas" : "Fakultas baru"}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => saveFacultyAction({ id: faculty?.id, code, name }),
          () => {
            toast.success("Fakultas disimpan");
            onClose();
          },
        )
      }
    >
      <TextField
        id="f-code"
        label="Kode"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        error={f.errors.code}
      />
      <TextField
        id="f-name"
        label="Nama fakultas"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={f.errors.name}
      />
    </FormDialog>
  );
}

function ProgramForm({
  program,
  facultyId,
  faculties,
  onClose,
}: {
  program: Program | null;
  facultyId: string;
  faculties: AdminFaculty[];
  onClose: () => void;
}) {
  const f = useAdminForm();
  const [v, setV] = useState({
    facultyId,
    code: program?.code ?? "",
    name: program?.name ?? "",
    degree: program?.degree ?? "S1",
    totalCredits: String(program?.total_credits ?? 144),
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={program ? "Ubah program studi" : "Program studi baru"}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => saveProgramAction({ ...v, id: program?.id }),
          () => {
            toast.success("Program studi disimpan");
            onClose();
          },
        )
      }
    >
      <SelectField
        id="pr-fac"
        label="Fakultas"
        options={faculties.map((x) => ({ value: x.id, label: x.name }))}
        value={v.facultyId}
        onChange={set("facultyId")}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField id="pr-code" label="Kode" value={v.code} onChange={set("code")} error={f.errors.code} />
        <SelectField
          id="pr-degree"
          label="Jenjang"
          options={DEGREES}
          value={v.degree}
          onChange={set("degree")}
        />
        <TextField
          id="pr-credits"
          label="Total SKS"
          type="number"
          inputMode="numeric"
          value={v.totalCredits}
          onChange={set("totalCredits")}
          error={f.errors.totalCredits}
        />
      </div>
      <TextField
        id="pr-name"
        label="Nama program studi"
        value={v.name}
        onChange={set("name")}
        error={f.errors.name}
      />
    </FormDialog>
  );
}

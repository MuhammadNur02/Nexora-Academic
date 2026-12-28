"use client";

import { RiClipboardLine, RiUpload2Line, RiUserAddLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadCsv, parseDelimited, toCsv } from "@/lib/csv";

import type { AdminUser, LecturerOption, ProgramOption } from "../queries";
import { CSV_USER_HEADER, mapUserCsv, RELIGIONS, ROLES, type CsvUserResult } from "../schemas";
import { createUserAction, importUsersAction, updateUserAction } from "../user-actions";
import { FormDialog, RowActions, SelectField, tableCls, TextField, useAdminForm } from "./form-kit";

type Props = { users: AdminUser[]; programs: ProgramOption[]; lecturers: LecturerOption[] };
type Credential = { email: string; password: string };

const ROLE_LABEL = { mahasiswa: "Mahasiswa", dosen: "Dosen", admin: "Admin" } as const;

/** FR-ADM-03 — akun single + impor CSV (Auth Admin API, server-only) + plotting dosen wali. */
export function UserManager({ users, programs, lecturers }: Props) {
  const [mode, setMode] = useState<"create" | "import" | AdminUser | null>(null);
  const [credentials, setCredentials] = useState<Credential[] | null>(null);
  const programOptions = programs.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` }));
  const lecturerOptions = lecturers.map((l) => ({ value: l.id, label: l.full_name }));
  const lecturerName = new Map(lecturers.map((l) => [l.id, l.full_name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={() => setMode("import")}>
          <RiUpload2Line aria-hidden />
          Impor CSV
        </Button>
        <Button onClick={() => setMode("create")}>
          <RiUserAddLine aria-hidden />
          Tambah pengguna
        </Button>
      </div>
      <div className={tableCls.wrap}>
        <table className={`${tableCls.table} min-w-[820px]`}>
          <caption className="sr-only">Pengguna</caption>
          <thead className={tableCls.head}>
            <tr>
              <th scope="col" className={tableCls.th}>
                Nama
              </th>
              <th scope="col" className={tableCls.th}>
                Peran
              </th>
              <th scope="col" className={tableCls.th}>
                NIM / NIDN
              </th>
              <th scope="col" className={tableCls.th}>
                Prodi
              </th>
              <th scope="col" className={tableCls.th}>
                Dosen wali
              </th>
              <th scope="col" className={tableCls.th}>
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={tableCls.row}>
                <td className={tableCls.td}>
                  <p className="font-medium">{u.full_name}</p>
                  <p className="text-[12px] text-muted-foreground">{u.email}</p>
                </td>
                <td className={tableCls.td}>
                  <Pill
                    tone={u.role === "admin" ? "highlight" : u.role === "dosen" ? "brand" : "neutral"}
                    label={ROLE_LABEL[u.role]}
                  />
                </td>
                <td className={`${tableCls.td} font-mono text-[13px]`}>{u.nim ?? u.nidn ?? "—"}</td>
                <td className={`${tableCls.td} text-[13px]`}>{u.study_programs?.code ?? "—"}</td>
                <td className={`${tableCls.td} text-[13px]`}>
                  {u.advisor_id ? lecturerName.get(u.advisor_id) : "—"}
                </td>
                <td className={tableCls.td}>
                  <RowActions name={u.full_name} onEdit={() => setMode(u)} />
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  Tidak ada pengguna yang cocok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {users.length === 200 && (
        <p className="text-[12px] text-muted-foreground">
          Menampilkan 200 hasil pertama — persempit pencarian.
        </p>
      )}

      {mode === "create" && (
        <CreateUserForm
          programs={programOptions}
          lecturers={lecturerOptions}
          onClose={() => setMode(null)}
          onCreated={(c) => setCredentials([c])}
        />
      )}
      {mode === "import" && (
        <ImportUsersDialog
          programs={programs}
          lecturers={lecturers}
          onClose={() => setMode(null)}
          onCreated={setCredentials}
        />
      )}
      {mode && typeof mode === "object" && (
        <EditUserForm
          key={mode.id}
          user={mode}
          programs={programOptions}
          lecturers={lecturerOptions}
          onClose={() => setMode(null)}
        />
      )}
      <CredentialsDialog credentials={credentials} onClose={() => setCredentials(null)} />
    </div>
  );
}

function CreateUserForm({
  programs,
  lecturers,
  onClose,
  onCreated,
}: {
  programs: { value: string; label: string }[];
  lecturers: { value: string; label: string }[];
  onClose: () => void;
  onCreated: (c: Credential) => void;
}) {
  const f = useAdminForm();
  const [v, setV] = useState({
    role: "mahasiswa" as (typeof ROLES)[number],
    fullName: "",
    email: "",
    nim: "",
    nidn: "",
    studyProgramId: "",
    advisorId: "",
    entryYear: String(new Date().getFullYear()),
    currentSemester: "1",
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  const student = v.role === "mahasiswa";
  return (
    <FormDialog
      open
      wide
      onOpenChange={(o) => !o && onClose()}
      title="Pengguna baru"
      description="Akun dibuat dengan password sementara yang ditampilkan sekali untuk diserahkan ke pengguna."
      pending={f.pending}
      formError={f.formError}
      submitLabel="Buat akun"
      onSubmit={() =>
        f.submit(
          () =>
            createUserAction({
              ...v,
              nim: student ? v.nim : undefined,
              nidn: v.role === "dosen" ? v.nidn || undefined : undefined,
              advisorId: student ? v.advisorId : "",
              entryYear: student && v.entryYear ? Number(v.entryYear) : null,
              currentSemester: student && v.currentSemester ? Number(v.currentSemester) : null,
            }),
          (c) => {
            toast.success(`Akun ${c.email} dibuat`);
            onClose();
            onCreated(c);
          },
        )
      }
    >
      <SelectField
        id="u-role"
        label="Peran"
        options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
        value={v.role}
        onChange={set("role")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="u-name"
          label="Nama lengkap"
          value={v.fullName}
          onChange={set("fullName")}
          error={f.errors.fullName}
        />
        <TextField
          id="u-email"
          label="Email kampus"
          type="email"
          value={v.email}
          onChange={set("email")}
          error={f.errors.email}
        />
        {student && (
          <TextField
            id="u-nim"
            label="NIM"
            inputMode="numeric"
            value={v.nim}
            onChange={set("nim")}
            error={f.errors.nim}
          />
        )}
        {v.role === "dosen" && (
          <TextField
            id="u-nidn"
            label="NIDN (opsional)"
            inputMode="numeric"
            value={v.nidn}
            onChange={set("nidn")}
            error={f.errors.nidn}
          />
        )}
        {v.role !== "admin" && (
          <SelectField
            id="u-prodi"
            label="Program studi"
            placeholder="—"
            options={programs}
            value={v.studyProgramId}
            onChange={set("studyProgramId")}
            error={f.errors.studyProgramId}
          />
        )}
        {student && (
          <>
            <SelectField
              id="u-advisor"
              label="Dosen wali"
              placeholder="—"
              options={lecturers}
              value={v.advisorId}
              onChange={set("advisorId")}
            />
            <TextField
              id="u-year"
              label="Angkatan"
              type="number"
              value={v.entryYear}
              onChange={set("entryYear")}
              error={f.errors.entryYear}
            />
            <TextField
              id="u-sem"
              label="Semester saat ini"
              type="number"
              min={1}
              max={14}
              value={v.currentSemester}
              onChange={set("currentSemester")}
              error={f.errors.currentSemester}
            />
          </>
        )}
      </div>
    </FormDialog>
  );
}

function EditUserForm({
  user,
  programs,
  lecturers,
  onClose,
}: {
  user: AdminUser;
  programs: { value: string; label: string }[];
  lecturers: { value: string; label: string }[];
  onClose: () => void;
}) {
  const f = useAdminForm();
  const [v, setV] = useState({
    fullName: user.full_name,
    studyProgramId: user.study_program_id ?? "",
    advisorId: user.advisor_id ?? "",
    currentSemester: user.current_semester ? String(user.current_semester) : "",
    nik: user.profile_private?.nik ?? "",
    religion: user.profile_private?.religion ?? "",
    gender: user.profile_private?.gender ?? "",
    birthPlace: user.profile_private?.birth_place ?? "",
    birthDate: user.profile_private?.birth_date ?? "",
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) =>
    setV((s) => ({ ...s, [k]: e.target.value }));
  const student = user.role === "mahasiswa";
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Ubah ${user.full_name}`}
      description={`${user.email} · ${ROLE_LABEL[user.role]}`}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () =>
            updateUserAction({
              id: user.id,
              fullName: v.fullName,
              studyProgramId: v.studyProgramId,
              advisorId: student ? v.advisorId : "",
              currentSemester: student && v.currentSemester ? Number(v.currentSemester) : null,
              nik: v.nik.trim(),
              religion: v.religion as (typeof RELIGIONS)[number] | "",
              gender: v.gender as "L" | "P" | "",
              birthPlace: v.birthPlace.trim(),
              birthDate: v.birthDate,
            }),
          () => {
            toast.success("Data pengguna diperbarui");
            onClose();
          },
        )
      }
    >
      <TextField
        id="e-name"
        label="Nama lengkap"
        value={v.fullName}
        onChange={set("fullName")}
        error={f.errors.fullName}
      />
      {user.role !== "admin" && (
        <SelectField
          id="e-prodi"
          label="Program studi"
          placeholder="—"
          options={programs}
          value={v.studyProgramId}
          onChange={set("studyProgramId")}
        />
      )}
      {student && (
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <SelectField
            id="e-advisor"
            label="Dosen wali"
            placeholder="—"
            options={lecturers}
            value={v.advisorId}
            onChange={set("advisorId")}
          />
          <TextField
            id="e-sem"
            label="Semester"
            type="number"
            min={1}
            max={14}
            value={v.currentSemester}
            onChange={set("currentSemester")}
          />
        </div>
      )}
      <fieldset className="space-y-4 border-t border-border pt-4">
        <legend className="pt-4 text-[13px] font-semibold text-muted-foreground">
          Data pribadi (rahasia)
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="e-nik"
            label="NIK"
            inputMode="numeric"
            maxLength={16}
            value={v.nik}
            onChange={set("nik")}
            error={f.errors.nik}
          />
          <SelectField
            id="e-religion"
            label="Agama"
            placeholder="—"
            options={RELIGIONS.map((r) => ({ value: r, label: r }))}
            value={v.religion}
            onChange={set("religion")}
          />
          <TextField
            id="e-birthplace"
            label="Tempat lahir"
            value={v.birthPlace}
            onChange={set("birthPlace")}
            error={f.errors.birthPlace}
          />
          <TextField
            id="e-birthdate"
            label="Tanggal lahir"
            type="date"
            value={v.birthDate}
            onChange={set("birthDate")}
            error={f.errors.birthDate}
          />
          <SelectField
            id="e-gender"
            label="Jenis kelamin"
            placeholder="—"
            options={[
              { value: "L", label: "Laki-laki" },
              { value: "P", label: "Perempuan" },
            ]}
            value={v.gender}
            onChange={set("gender")}
          />
        </div>
      </fieldset>
    </FormDialog>
  );
}

function ImportUsersDialog({
  programs,
  lecturers,
  onClose,
  onCreated,
}: {
  programs: ProgramOption[];
  lecturers: LecturerOption[];
  onClose: () => void;
  onCreated: (c: Credential[]) => void;
}) {
  const [result, setResult] = useState<CsvUserResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, startTransition] = useTransition();
  const lookups = {
    programs: new Map(programs.map((p) => [p.code.toUpperCase(), p.id])),
    lecturers: new Map(
      lecturers.flatMap((l) => [
        [l.email.toLowerCase(), l.id] as const,
        ...(l.nidn ? [[l.nidn, l.id] as const] : []),
      ]),
    ),
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Impor pengguna dari CSV</DialogTitle>
          <DialogDescription>
            Header: {CSV_USER_HEADER.join(", ")}. Kolom prodi = kode prodi, dosen_wali = email atau NIDN
            dosen. Maks. 500 baris.
          </DialogDescription>
        </DialogHeader>
        <Button
          variant="ghost"
          size="sm"
          className="w-fit"
          onClick={() =>
            downloadCsv(
              "template-pengguna",
              toCsv(
                [...CSV_USER_HEADER],
                [
                  [
                    "mahasiswa",
                    "Nama Mahasiswa",
                    "nama@nexora.ac.id",
                    "2654010001",
                    "PIF",
                    "dosen.demo@nexora.ac.id",
                    2026,
                    1,
                  ],
                ],
              ),
            )
          }
        >
          Unduh template CSV
        </Button>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface-muted/50 p-6 text-center text-[14px] hover:bg-surface-muted">
          <RiUpload2Line size={22} aria-hidden className="text-brand" />
          <span className="font-medium">{fileName || "Pilih file CSV"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Pilih file CSV pengguna"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setFileName(file.name);
              if (file.size > 1024 * 1024) {
                setResult({ rows: [], errors: [{ line: 0, message: "File lebih dari 1 MB" }] });
                return;
              }
              setResult(mapUserCsv(parseDelimited(await file.text()), lookups));
            }}
          />
        </label>
        {result && (
          <div className="space-y-2 text-[13px]" aria-live="polite">
            <p>
              <strong>{result.rows.length}</strong> akun siap dibuat.
            </p>
            {result.errors.length > 0 && (
              <ul
                role="alert"
                className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-danger-soft px-4 py-3 text-destructive"
              >
                {result.errors.map((e, i) => (
                  <li key={i}>
                    {e.line > 0 ? `Baris ${e.line}: ` : ""}
                    {e.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Batal
          </Button>
          <Button
            loading={pending}
            disabled={!result?.rows.length || Boolean(result.errors.length)}
            onClick={() =>
              startTransition(async () => {
                if (!result) return;
                const r = await importUsersAction({ rows: result.rows.map((x) => x.input) });
                if (!r.ok) {
                  toast.error(r.error);
                  return;
                }
                if (r.data.failed.length) {
                  toast.warning(
                    `${r.data.created.length} dibuat, ${r.data.failed.length} gagal: ${r.data.failed[0]?.error ?? ""}`,
                  );
                } else toast.success(`${r.data.created.length} akun dibuat`);
                onClose();
                if (r.data.created.length) onCreated(r.data.created);
              })
            }
          >
            Buat {result?.rows.length || ""} akun
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Password sementara hanya ada di memori browser admin; tidak disimpan di server. */
function CredentialsDialog({
  credentials,
  onClose,
}: {
  credentials: Credential[] | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={credentials !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Password sementara</DialogTitle>
          <DialogDescription>
            Ditampilkan sekali. Serahkan secara pribadi; pengguna sebaiknya segera menggantinya di menu
            Profil.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {credentials?.map((c) => (
            <li
              key={c.email}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 py-2 text-[13px]"
            >
              <span className="truncate">{c.email}</span>
              <code className="font-mono font-semibold" data-testid="temp-password">
                {c.password}
              </code>
            </li>
          ))}
        </ul>
        <DialogFooter>
          {credentials && credentials.length > 1 && (
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "akun-baru",
                  toCsv(
                    ["email", "password_sementara"],
                    credentials.map((c) => [c.email, c.password]),
                  ),
                )
              }
            >
              Unduh CSV
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() =>
              void navigator.clipboard
                .writeText(credentials?.map((c) => `${c.email}\t${c.password}`).join("\n") ?? "")
                .then(() => toast.success("Disalin"))
            }
          >
            <RiClipboardLine aria-hidden />
            Salin
          </Button>
          <Button onClick={onClose}>Selesai</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

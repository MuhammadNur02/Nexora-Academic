"use client";

import {
  RiArrowGoBackLine,
  RiDownload2Line,
  RiFileExcel2Line,
  RiLockLine,
  RiShieldCheckLine,
  RiTeamLine,
  RiUpload2Line,
} from "@remixicon/react";
import { cn } from "cn";
import { useRef, useState, useTransition, type ClipboardEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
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
import { buildXlsx, downloadXlsx } from "@/lib/xlsx";

import { finalizeGradesAction, resetAssignmentOverrideAction, updateGradesAction } from "../grade-actions";
import type { GradebookRow } from "../grade-queries";
import {
  GRADE_FIELD_LABEL,
  GRADE_FIELDS,
  mapGradeImport,
  parseScore,
  type GradeUpdateItem,
  type ImportResult,
} from "../grade-rules";

type Weights = { assignment: number; mid: number; final: number; attendance: number };

type Props = { classId: string; rows: GradebookRow[]; weights: Weights; fileName: string };

const fmt = (v: number | null) => (v === null ? "" : String(v));

/** FR-NIL — gradebook dosen: sel inline, tempel dari spreadsheet, impor/ekspor, finalisasi. */
export function Gradebook({ classId, rows, weights, fileName }: Props) {
  const tableRef = useRef<HTMLTableElement>(null);
  const [importOpen, setImportOpen] = useState(false);
  const finalized = rows.length > 0 && rows.every((r) => r.isFinalized);
  const anyFinal = rows.some((r) => r.isFinalized);
  const incomplete = rows.filter((r) => !r.isFinalized && (r.mid === null || r.final === null)).length;

  function focusCell(row: number, col: number) {
    tableRef.current?.querySelector<HTMLInputElement>(`input[data-row="${row}"][data-col="${col}"]`)?.focus();
  }

  async function save(items: GradeUpdateItem[]) {
    const r = await updateGradesAction({ classId, items });
    if (!r.ok) {
      toast.error(r.error);
      return false;
    }
    return true;
  }

  /** Tempel blok dari Excel/Sheets mulai sel (row, col) ke kanan & bawah. */
  async function pasteGrid(text: string, row: number, col: number) {
    const grid = parseDelimited(text, "\t");
    const items: GradeUpdateItem[] = [];
    const errors: string[] = [];
    grid.forEach((cells, dr) => {
      const target = rows[row + dr];
      if (!target || target.isFinalized) return;
      const item: GradeUpdateItem = { gradeId: target.gradeId };
      cells.forEach((raw, dc) => {
        const field = GRADE_FIELDS[col + dc];
        if (!field) return;
        const p = parseScore(raw);
        if (!p.ok) errors.push(`${target.nim} ${GRADE_FIELD_LABEL[field]}: ${p.error}`);
        else item[field] = p.value;
      });
      if (Object.keys(item).length > 1) items.push(item);
    });
    if (errors.length) {
      toast.error(
        `Tempel dibatalkan: ${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} lainnya)` : ""}`,
      );
      return;
    }
    if (!items.length) return;
    if (await save(items)) toast.success(`${items.length} baris nilai ditempel`);
  }

  const exportRows = () =>
    rows.map((r) => [
      r.nim,
      r.name,
      r.assignment,
      r.mid,
      r.final,
      r.attendance,
      r.total,
      r.letter ?? "",
      r.isFinalized ? "Final" : "Draf",
    ]);
  const exportHeader = ["NIM", "Nama", "Tugas", "UTS", "UAS", "Kehadiran", "Nilai Akhir", "Huruf", "Status"];

  if (rows.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState
          icon={RiTeamLine}
          title="Belum ada peserta"
          description="Gradebook terisi setelah KRS mahasiswa disetujui."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          Bobot: Tugas {weights.assignment}% · UTS {weights.mid}% · UAS {weights.final}% · Kehadiran{" "}
          {weights.attendance}%
        </p>
        <div className="flex flex-wrap gap-2">
          {!finalized && (
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
              <RiUpload2Line aria-hidden />
              Impor CSV
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadCsv(fileName, toCsv(exportHeader, exportRows()))}
          >
            <RiDownload2Line aria-hidden />
            Ekspor CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadXlsx(fileName, buildXlsx("Nilai", exportHeader, exportRows()))}
          >
            <RiFileExcel2Line aria-hidden />
            Ekspor XLSX
          </Button>
          {!finalized && (
            <ConfirmAction
              trigger={
                <Button size="sm">
                  <RiShieldCheckLine aria-hidden />
                  Finalisasi nilai
                </Button>
              }
              title="Finalisasi nilai kelas?"
              description={
                incomplete > 0
                  ? `${incomplete} mahasiswa belum memiliki nilai UTS/UAS — lengkapi dulu sebelum finalisasi.`
                  : "Nilai yang sudah final tidak dapat diubah lagi oleh dosen dan langsung tampil di KHS mahasiswa. Mahasiswa akan menerima notifikasi."
              }
              confirmLabel="Finalisasi"
              destructive={false}
              successMessage="Nilai difinalisasi"
              onConfirm={async () => {
                const r = await finalizeGradesAction({ classId });
                return r.ok ? { ok: true } : r;
              }}
            />
          )}
        </div>
      </div>

      {finalized ? (
        <p className="flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-[13px] text-success">
          <RiLockLine size={16} aria-hidden />
          Nilai kelas sudah final. Perubahan hanya dapat dilakukan oleh Admin Akademik.
        </p>
      ) : (
        <p className="text-[12px] text-muted-foreground">
          Ketik nilai lalu Enter (pindah ke bawah) atau Tab. Tempel blok sel langsung dari Excel/Google
          Sheets. Esc membatalkan.
        </p>
      )}

      <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
        <table
          ref={tableRef}
          className="w-full min-w-[860px] border-separate border-spacing-0 text-left text-[14px]"
        >
          <caption className="sr-only">Gradebook kelas</caption>
          <thead className="text-[12px] text-muted-foreground">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 border-b border-border bg-card px-4 py-3 font-medium"
              >
                NIM
              </th>
              <th
                scope="col"
                className="sticky left-[104px] z-10 border-r border-b border-border bg-card px-4 py-3 font-medium"
              >
                Nama
              </th>
              {GRADE_FIELDS.map((f) => (
                <th key={f} scope="col" className="border-b border-border px-3 py-3 text-right font-medium">
                  {GRADE_FIELD_LABEL[f]}
                </th>
              ))}
              <th scope="col" className="border-b border-border px-3 py-3 text-right font-medium">
                Kehadiran
              </th>
              <th scope="col" className="border-b border-border px-3 py-3 text-right font-medium">
                Nilai akhir
              </th>
              <th scope="col" className="border-b border-border px-4 py-3 font-medium">
                Huruf
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r.gradeId} className="group">
                <td className="sticky left-0 z-10 w-[104px] border-b border-border bg-card px-4 py-2 font-mono text-[13px] tabular-nums group-last:border-0">
                  {r.nim}
                </td>
                <th
                  scope="row"
                  className="sticky left-[104px] z-10 max-w-56 truncate border-r border-b border-border bg-card px-4 py-2 font-medium group-last:border-b-0"
                >
                  {r.name}
                </th>
                {GRADE_FIELDS.map((f, ci) => (
                  <td key={f} className="border-b border-border px-2 py-1.5 text-right group-last:border-0">
                    <div className="flex items-center justify-end gap-1">
                      {f === "assignment" && r.override && !r.isFinalized && (
                        <ResetOverride classId={classId} gradeId={r.gradeId} name={r.name} />
                      )}
                      <GradeCell
                        key={`${r.gradeId}-${f}-${fmt(r[f])}`}
                        value={r[f]}
                        label={`${GRADE_FIELD_LABEL[f]} ${r.name}`}
                        readOnly={r.isFinalized}
                        row={ri}
                        col={ci}
                        marker={f === "assignment" ? (r.override ? "manual" : "otomatis") : undefined}
                        onCommit={(value) => save([{ gradeId: r.gradeId, [f]: value }])}
                        onPaste={(text) => pasteGrid(text, ri, ci)}
                        onMove={focusCell}
                      />
                    </div>
                  </td>
                ))}
                <td className="border-b border-border px-3 py-2 text-right text-muted-foreground tabular-nums group-last:border-0">
                  {r.attendance ?? "—"}
                </td>
                <td className="border-b border-border px-3 py-2 text-right font-semibold tabular-nums group-last:border-0">
                  {r.total ?? "—"}
                </td>
                <td className="border-b border-border px-4 py-2 group-last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="w-6 font-semibold">{r.letter ?? "—"}</span>
                    {r.isFinalized && anyFinal && <Pill tone="success" label="Final" />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        rows={rows}
        onApply={async (items) => {
          const ok = await save(items);
          if (ok) {
            toast.success(`${items.length} baris nilai diimpor`);
            setImportOpen(false);
          }
        }}
      />
    </div>
  );
}

function GradeCell({
  value,
  label,
  readOnly,
  row,
  col,
  marker,
  onCommit,
  onPaste,
  onMove,
}: {
  value: number | null;
  label: string;
  readOnly: boolean;
  row: number;
  col: number;
  marker?: string;
  onCommit: (value: number | null) => Promise<boolean>;
  onPaste: (text: string) => void;
  onMove: (row: number, col: number) => void;
}) {
  const [draft, setDraft] = useState(fmt(value));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function commit() {
    if (draft.trim() === fmt(value)) {
      setError(null);
      return;
    }
    const p = parseScore(draft);
    if (!p.ok) {
      setError(p.error);
      return;
    }
    setError(null);
    startTransition(async () => {
      const ok = await onCommit(p.value);
      if (!ok) setDraft(fmt(value));
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
      onMove(e.shiftKey ? row - 1 : row + 1, col);
    } else if (e.key === "Escape") {
      setDraft(fmt(value));
      setError(null);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onMove(row + 1, col);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onMove(row - 1, col);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text/plain");
    if (/[\t\n]/.test(text.trim())) {
      e.preventDefault();
      onPaste(text);
    }
  }

  if (readOnly) {
    return <span className="inline-block w-16 px-2 text-right font-medium tabular-nums">{value ?? "—"}</span>;
  }
  return (
    <span className="relative inline-flex flex-col items-end">
      <input
        aria-label={label}
        aria-invalid={Boolean(error) || undefined}
        title={error ?? (marker ? `Nilai ${marker}` : undefined)}
        data-row={row}
        data-col={col}
        inputMode="decimal"
        value={draft}
        disabled={pending}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
        onPaste={handlePaste}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(
          "h-9 w-16 rounded-lg border border-transparent bg-transparent px-2 text-right font-medium tabular-nums transition-colors outline-none",
          "hover:border-border focus:border-ring focus:bg-surface focus:ring-4 focus:ring-ring/20",
          pending && "opacity-60",
          error && "border-destructive bg-danger-soft",
          marker === "manual" && "text-brand",
        )}
      />
      {marker && <span className="text-[10px] leading-none text-muted-foreground">{marker}</span>}
    </span>
  );
}

function ResetOverride({ classId, gradeId, name }: { classId: string; gradeId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Kembalikan nilai tugas ${name} ke otomatis`}
      title="Kembalikan ke rata-rata otomatis"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await resetAssignmentOverrideAction({ classId, gradeId });
          if (!r.ok) toast.error(r.error);
        })
      }
    >
      <RiArrowGoBackLine aria-hidden />
    </Button>
  );
}

function ImportDialog({
  open,
  onOpenChange,
  rows,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rows: GradebookRow[];
  onApply: (items: GradeUpdateItem[]) => Promise<void>;
}) {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, startTransition] = useTransition();
  const byNim = new Map(rows.map((r) => [r.nim, r]));
  const lockedNims = rows.filter((r) => r.isFinalized).map((r) => r.nim);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setResult({ rows: [], fields: [], errors: [{ line: 0, message: "File lebih dari 1 MB" }] });
      return;
    }
    setFileName(file.name);
    const text = await file.text();
    const res = mapGradeImport(
      parseDelimited(text),
      new Set(rows.filter((r) => !r.isFinalized).map((r) => r.nim)),
    );
    setResult(res);
  }

  const items: GradeUpdateItem[] =
    result?.rows.flatMap((r) => {
      const g = byNim.get(r.nim);
      if (!g) return [];
      const item: GradeUpdateItem = { gradeId: g.gradeId };
      for (const f of result.fields) item[f] = r[f] ?? null;
      return [item];
    }) ?? [];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setResult(null);
          setFileName("");
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Impor nilai dari CSV</DialogTitle>
          <DialogDescription>
            Baris pertama berisi header: <strong>NIM</strong> dan salah satu/lebih dari <strong>UTS</strong>,{" "}
            <strong>UAS</strong>, <strong>Tugas</strong>. Pemisah koma, titik koma, atau tab. Sel kosong
            mengosongkan nilai.
          </DialogDescription>
        </DialogHeader>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface-muted/50 p-6 text-center text-[14px] hover:bg-surface-muted">
          <RiUpload2Line size={22} aria-hidden className="text-brand" />
          <span className="font-medium">{fileName || "Pilih file CSV"}</span>
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="sr-only"
            aria-label="Pilih file CSV nilai"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </label>
        {lockedNims.length > 0 && (
          <p className="text-[12px] text-muted-foreground">
            {lockedNims.length} mahasiswa dengan nilai final dilewati.
          </p>
        )}
        {result && (
          <div className="space-y-2 text-[13px]" aria-live="polite">
            <p>
              <strong>{items.length}</strong> baris siap diimpor
              {result.fields.length > 0 && ` (${result.fields.map((f) => GRADE_FIELD_LABEL[f]).join(", ")})`}.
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
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Batal
          </Button>
          <Button
            disabled={!items.length || Boolean(result?.errors.length)}
            loading={pending}
            onClick={() => startTransition(() => onApply(items))}
          >
            Impor {items.length || ""} baris
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

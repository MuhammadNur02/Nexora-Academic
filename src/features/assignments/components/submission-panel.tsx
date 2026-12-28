"use client";

import {
  RiCloseLine,
  RiDownload2Line,
  RiErrorWarningLine,
  RiFileTextLine,
  RiLockLine,
  RiRefreshLine,
} from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

import { FileDropzone } from "@/components/shared/file-dropzone";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatFileSize, formatNumber } from "@/lib/format";
import { uploadWithProgress } from "@/lib/upload";

import {
  getSubmissionFileUrlAction,
  prepareSubmissionUploadAction,
  submitAssignmentAction,
} from "../actions";
import type { AssignmentDetail } from "../queries";
import { formatExtensions, uploadContentType, validateSubmissionFile } from "../rules";

type Props = { assignment: AssignmentDetail };

export function SubmissionPanel({ assignment: a }: Props) {
  const sub = a.submission;
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState(sub?.note ?? "");
  const [replacing, setReplacing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const busy = progress !== null;

  const rules = { allowedExtensions: a.allowedExtensions, maxFileMb: a.maxFileMb };
  const hint = `${formatExtensions(a.allowedExtensions)} · maks. ${a.maxFileMb} MB`;

  async function submit() {
    if (!file || busy) return;
    setError(null);
    setProgress(0);
    try {
      const contentType = uploadContentType(file);
      const prep = await prepareSubmissionUploadAction({
        assignmentId: a.id,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      });
      if (!prep.ok) {
        setFile(null); // ditolak server (aturan file) → kembali ke pemilih berkas
        throw new Error(prep.error);
      }
      try {
        await uploadWithProgress(prep.data.signedUrl, file, contentType, setProgress);
      } catch {
        throw new Error("Unggahan gagal. Periksa koneksi lalu coba lagi.");
      }
      const res = await submitAssignmentAction({
        assignmentId: a.id,
        path: prep.data.path,
        fileName: file.name,
        note: note.trim() || undefined,
      });
      if (!res.ok) {
        setFile(null); // mis. isi file tidak sesuai format → pilih berkas lain
        throw new Error(res.error);
      }
      toast.success(
        res.data.status === "late" ? "Tugas terkumpul (terlambat)" : "Tugas berhasil dikumpulkan",
      );
      setFile(null);
      setReplacing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setProgress(null);
    }
  }

  async function download() {
    setDownloading(true);
    const res = await getSubmissionFileUrlAction({ assignmentId: a.id });
    setDownloading(false);
    if (!res.ok) toast.error(res.error);
    else window.location.assign(res.data.url);
  }

  const showForm = a.window.canSubmit && (!sub || replacing);

  return (
    <section
      aria-labelledby="pengumpulan"
      className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="pengumpulan" className="text-lg font-semibold">
          Pengumpulan
        </h2>
        <StatusBadge kind="submission" status={a.status} />
      </div>

      {/* FR-TGS-06: nilai & feedback */}
      {a.status === "graded" && sub && (
        <div className="space-y-3 rounded-2xl bg-success-soft p-5">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-success">{formatNumber(sub.score ?? 0)}</span>
            <span className="text-muted-foreground">/ {formatNumber(a.maxScore)}</span>
          </div>
          {sub.feedback && (
            <blockquote className="border-l-4 border-success/40 pl-4 text-[15px]">{sub.feedback}</blockquote>
          )}
          {sub.graded_at && (
            <p className="text-[13px] text-muted-foreground">Dinilai {formatDateTime(sub.graded_at)}</p>
          )}
        </div>
      )}

      {sub && !replacing && (
        <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-brand">
            <RiFileTextLine size={22} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium" title={sub.file_name}>
              {sub.file_name}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {formatFileSize(sub.file_size)} · {formatDateTime(sub.submitted_at)}
              {sub.attempt > 1 && ` · pengumpulan ke-${sub.attempt}`}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={download}
            loading={downloading}
            aria-label={`Unduh ${sub.file_name}`}
          >
            <RiDownload2Line aria-hidden />
          </Button>
        </div>
      )}

      {sub?.note && !replacing && <p className="text-[14px] text-muted-foreground">Catatan: {sub.note}</p>}

      {a.window.reason === "graded" && (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <RiLockLine size={16} aria-hidden /> Tugas sudah dinilai, pengumpulan terkunci.
        </p>
      )}
      {a.window.reason === "closed" && (
        <p className="flex items-center gap-2 rounded-2xl bg-muted p-4 text-[14px] text-muted-foreground">
          <RiLockLine size={18} aria-hidden className="shrink-0" />
          {sub
            ? "Tenggat sudah lewat. Berkas tidak dapat diganti lagi."
            : "Pengumpulan ditutup. Tugas ini tidak menerima keterlambatan."}
        </p>
      )}

      {sub && a.window.canSubmit && !replacing && (
        <Button variant="outline" onClick={() => setReplacing(true)}>
          <RiRefreshLine aria-hidden />
          Ganti berkas
        </Button>
      )}

      {showForm && (
        <div className="space-y-4">
          {a.window.willBeLate && (
            <p className="flex items-center gap-2 rounded-2xl bg-warning-soft p-4 text-[14px] text-warning">
              <RiErrorWarningLine size={18} aria-hidden className="shrink-0" />
              Tenggat sudah lewat. Pengumpulan akan tercatat terlambat.
            </p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {file ? (
              <motion.div
                key="file"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-3 rounded-2xl border border-border p-4"
              >
                <RiFileTextLine size={22} aria-hidden className="shrink-0 text-brand" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{file.name}</p>
                  <p className="text-[13px] text-muted-foreground">{formatFileSize(file.size)}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  onClick={() => setFile(null)}
                  aria-label="Batalkan berkas terpilih"
                >
                  <RiCloseLine aria-hidden />
                </Button>
              </motion.div>
            ) : (
              <motion.div key="drop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <FileDropzone
                  extensions={a.allowedExtensions}
                  validate={(f) => validateSubmissionFile(f, rules)}
                  onFile={(f) => {
                    setError(null);
                    setFile(f);
                  }}
                  hint={hint}
                  label="Pilih berkas tugas"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-1.5">
            <label htmlFor="note" className="text-[13px] font-medium">
              Catatan untuk dosen <span className="text-muted-foreground">(opsional)</span>
            </label>
            <Textarea
              id="note"
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
              rows={3}
            />
          </div>

          {progress !== null && (
            <div className="space-y-1.5" aria-live="polite">
              <Progress value={progress} aria-label="Progres unggahan" className="h-2" />
              <p className="text-[13px] text-muted-foreground">Mengunggah… {progress}%</p>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-2xl bg-danger-soft p-4 text-[14px] text-destructive"
            >
              <RiErrorWarningLine size={18} aria-hidden className="shrink-0" />
              {error}
            </p>
          )}

          <div className={cn("flex flex-wrap gap-2", replacing && "justify-between")}>
            <Button size="lg" onClick={submit} disabled={!file} loading={busy}>
              {sub ? "Kumpulkan ulang" : "Kumpulkan tugas"}
            </Button>
            {replacing && (
              <Button
                variant="ghost"
                size="lg"
                disabled={busy}
                onClick={() => {
                  setReplacing(false);
                  setFile(null);
                  setError(null);
                }}
              >
                Batal
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

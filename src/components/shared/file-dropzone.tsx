"use client";

import { RiErrorWarningLine, RiUploadCloud2Line } from "@remixicon/react";
import { cn } from "cn";
import { useState } from "react";
import { useDropzone } from "react-dropzone";

type FileDropzoneProps = {
  /** Ekstensi tanpa titik, untuk filter dialog pemilih file (bukan pengaman — validasi tetap di `validate`). */
  extensions: readonly string[];
  /** Kembalikan pesan galat atau null. Dipanggil untuk file yang di-drop maupun dipilih. */
  validate: (file: File) => string | null;
  onFile: (file: File) => void;
  hint: string;
  disabled?: boolean;
  label?: string;
  className?: string;
};

/** Drag-and-drop satu file (T3.5.3). Galat validasi tampil inline dengan role="alert". */
export function FileDropzone({
  extensions,
  validate,
  onFile,
  hint,
  disabled,
  label = "Pilih berkas",
  className,
}: FileDropzoneProps) {
  const [error, setError] = useState<string | null>(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    disabled,
    // Tanpa `accept`: file yang tidak sesuai tetap sampai ke `validate` agar pesannya jelas
    onDrop: (accepted, rejected) => {
      const file = accepted[0] ?? rejected[0]?.file;
      if (!file) return;
      if (accepted.length + rejected.length > 1) {
        setError("Pilih satu berkas saja.");
        return;
      }
      const msg = validate(file);
      setError(msg);
      if (!msg) onFile(file);
    },
  });

  return (
    <div className={cn("space-y-2", className)}>
      <div
        {...getRootProps({
          className: cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
            isDragActive
              ? "border-brand bg-brand-soft"
              : "border-border bg-surface-muted/50 hover:border-brand/50",
            error && "border-destructive/60",
            disabled && "pointer-events-none opacity-60",
          ),
          "aria-label": label,
          role: "button",
        })}
      >
        <input
          {...getInputProps({ "aria-label": label, accept: extensions.map((e) => `.${e}`).join(",") })}
        />
        <span className="flex size-14 items-center justify-center rounded-full bg-surface text-brand shadow-card">
          <RiUploadCloud2Line size={28} aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="font-semibold">
            {isDragActive ? "Lepaskan untuk mengunggah" : "Seret berkas ke sini atau klik untuk memilih"}
          </p>
          <p className="text-[13px] text-muted-foreground">{hint}</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-2 text-[13px] font-medium text-destructive">
          <RiErrorWarningLine size={16} aria-hidden className="shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

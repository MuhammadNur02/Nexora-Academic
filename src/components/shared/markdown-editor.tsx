"use client";

import { cn } from "cn";
import { useId, useState } from "react";

import { Markdown } from "@/components/shared/markdown";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  invalid?: boolean;
  "aria-describedby"?: string;
};

/** Textarea Markdown dengan pratinjau (aman: dirender via <Markdown>, tanpa HTML mentah). */
export function MarkdownEditor({
  id,
  value,
  onChange,
  rows = 8,
  maxLength,
  placeholder,
  invalid,
  ...rest
}: Props) {
  const [mode, setMode] = useState<"write" | "preview">("write");
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="space-y-2">
      <div
        role="tablist"
        aria-label="Mode editor"
        className="flex w-fit gap-1 rounded-full bg-surface-muted p-1"
      >
        {(["write", "preview"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            aria-controls={`${inputId}-${m}`}
            onClick={() => setMode(m)}
            className={cn(
              "h-8 rounded-full px-3 text-[13px] font-medium transition-colors",
              mode === m
                ? "bg-surface text-foreground shadow-card"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m === "write" ? "Tulis" : "Pratinjau"}
          </button>
        ))}
      </div>
      <div id={`${inputId}-write`} role="tabpanel" hidden={mode !== "write"}>
        <Textarea
          id={inputId}
          rows={rows}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={rest["aria-describedby"]}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-[13px]"
        />
        <p className="mt-1 text-[12px] text-muted-foreground">
          Mendukung Markdown: **tebal**, _miring_, daftar (-), tautan [teks](https://…).
        </p>
      </div>
      <div
        id={`${inputId}-preview`}
        role="tabpanel"
        hidden={mode !== "preview"}
        className="min-h-32 rounded-2xl border border-border bg-surface-muted/50 p-4"
      >
        {value.trim() ? (
          <Markdown>{value}</Markdown>
        ) : (
          <p className="text-[13px] text-muted-foreground">Belum ada isi untuk dipratinjau.</p>
        )}
      </div>
    </div>
  );
}

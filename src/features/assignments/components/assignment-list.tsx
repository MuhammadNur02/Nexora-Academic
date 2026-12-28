"use client";

import { RiArrowUpDownLine, RiTaskLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { formatDate, formatDateTime, formatDueRelative, formatNumber, formatTime } from "@/lib/format";

import type { AssignmentListItem } from "../queries";

type Group = "pending" | "submitted" | "graded";
type Filter = "all" | Group;

const GROUPS: { value: Group; label: string }[] = [
  { value: "pending", label: "Belum dikumpulkan" },
  { value: "submitted", label: "Sudah dikumpulkan" },
  { value: "graded", label: "Dinilai" },
];

const groupOf = (a: AssignmentListItem): Group =>
  a.status === "graded" ? "graded" : a.status === "pending" ? "pending" : "submitted";

const DAY_MS = 86_400_000;

/** Pil status: tenggat relatif untuk yang belum dikumpulkan, status/nilai untuk yang lain. */
function statusPill(a: AssignmentListItem, nowMs: number): { label: string; className: string } {
  if (a.status === "graded") {
    return {
      label: a.score != null ? `Nilai ${formatNumber(a.score)}` : "Dinilai",
      className: "bg-success-soft text-success",
    };
  }
  if (a.status === "submitted") return { label: "Menunggu nilai", className: "bg-info-soft text-info" };
  if (a.status === "late") return { label: "Terlambat", className: "bg-warning-soft text-warning" };
  const left = Date.parse(a.dueAt) - nowMs;
  if (!a.open) return { label: "Ditutup", className: "bg-danger-soft text-destructive" };
  if (left < 0) return { label: "Lewat tenggat", className: "bg-warning-soft text-warning" };
  if (left < DAY_MS) return { label: formatDueRelative(a.dueAt, nowMs), className: "bg-gold text-ink" };
  if (left < 7 * DAY_MS)
    return { label: formatDueRelative(a.dueAt, nowMs), className: "bg-brand-soft text-brand" };
  return { label: formatDueRelative(a.dueAt, nowMs), className: "bg-muted text-muted-foreground" };
}

/** FR-TGS-01: tabel tugas dikelompokkan per status + filter (segmented) + urutan tenggat. */
export function AssignmentList({ items, nowMs }: { items: AssignmentListItem[]; nowMs: number }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [nearestFirst, setNearestFirst] = useState(true);
  const count = (f: Filter) => (f === "all" ? items.length : items.filter((i) => groupOf(i) === f).length);

  const byDue = (x: AssignmentListItem, y: AssignmentListItem) =>
    (Date.parse(x.dueAt) - Date.parse(y.dueAt)) * (nearestFirst ? 1 : -1);
  const groups = GROUPS.filter((g) => filter === "all" || filter === g.value)
    .map((g) => ({
      ...g,
      rows: items
        .filter((i) => groupOf(i) === g.value)
        .sort((x, y) => (g.value === "pending" ? byDue(x, y) : -byDue(x, y))),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="radiogroup"
          aria-label="Filter status tugas"
          className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-surface-muted p-1"
        >
          {(["all", ...GROUPS.map((g) => g.value)] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2 rounded-lg px-4 text-[14px] whitespace-nowrap transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                filter === f
                  ? "bg-surface font-semibold text-foreground shadow-card"
                  : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              {f === "all" ? "Semua" : GROUPS.find((g) => g.value === f)?.label}
              <span className="text-[12px] font-medium text-muted-foreground tabular">{count(f)}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setNearestFirst((v) => !v)}
          aria-label={`Urutkan tenggat: ${nearestFirst ? "terdekat" : "terjauh"} lebih dulu. Klik untuk membalik.`}
          className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
        >
          <RiArrowUpDownLine size={16} aria-hidden className="text-muted-foreground" />
          Urutkan: tenggat {nearestFirst ? "terdekat" : "terjauh"}
        </button>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={RiTaskLine}
          title={filter === "all" ? "Belum ada tugas" : "Tidak ada tugas dengan status ini"}
          description={filter === "all" ? "Tugas dari dosen akan muncul di sini." : undefined}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div
            aria-hidden
            className="hidden grid-cols-[minmax(0,34fr)_minmax(0,23fr)_minmax(0,15fr)_minmax(0,15fr)_minmax(0,13fr)] gap-4 border-b border-border bg-foreground/[0.02] px-6 py-3 text-[12px] font-semibold text-muted-foreground md:grid"
          >
            <span>Tugas</span>
            <span>Mata kuliah</span>
            <span>Tenggat</span>
            <span>Status</span>
            <span />
          </div>
          {groups.map((g) => (
            <section key={g.value} aria-label={`${g.label}, ${g.rows.length} tugas`}>
              <h2 className="border-b border-border bg-foreground/[0.012] px-6 py-2.5 font-sans text-[12px] font-semibold text-muted-foreground">
                {g.label} · {g.rows.length}
              </h2>
              <ul>
                {g.rows.map((a) => {
                  const pill = statusPill(a, nowMs);
                  const canSubmit = a.status === "pending" && a.open;
                  return (
                    <li
                      key={a.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-border px-5 py-3.5 last:border-b-0 md:grid-cols-[minmax(0,34fr)_minmax(0,23fr)_minmax(0,15fr)_minmax(0,15fr)_minmax(0,13fr)] md:px-6"
                    >
                      <div className="col-span-2 min-w-0 space-y-[3px] md:col-span-1">
                        <Link
                          id={`tugas-${a.id}`}
                          href={`/mahasiswa/tugas/${a.id}`}
                          className="block truncate rounded text-[14px] font-semibold outline-none hover:text-brand focus-visible:ring-4 focus-visible:ring-ring/20"
                        >
                          {a.title}
                        </Link>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {a.submittedAt && a.status !== "pending"
                            ? `Dikumpulkan ${formatDateTime(a.submittedAt)}`
                            : a.summary || (a.allowLate ? "Keterlambatan diizinkan" : "Tanpa keterlambatan")}
                        </p>
                      </div>
                      <div className="col-span-2 min-w-0 space-y-[3px] md:col-span-1">
                        <p className="truncate text-[14px] font-semibold">{a.courseName}</p>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {a.courseCode} · {a.lecturer ?? `Kelas ${a.className}`}
                        </p>
                      </div>
                      <div className="min-w-0 space-y-[3px]">
                        <p className="text-[14px] font-semibold tabular">
                          <span className="font-normal text-muted-foreground md:hidden">Tenggat </span>
                          {formatDate(a.dueAt)}
                        </p>
                        <p className="text-[12px] text-muted-foreground tabular">{formatTime(a.dueAt)} WIB</p>
                      </div>
                      <div className="justify-self-end md:justify-self-start">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap",
                            pill.className,
                          )}
                        >
                          {pill.label}
                        </span>
                      </div>
                      <div className="col-span-2 md:col-span-1 md:justify-self-end">
                        <Link
                          href={`/mahasiswa/tugas/${a.id}`}
                          aria-describedby={`tugas-${a.id}`}
                          className={cn(
                            "inline-flex items-center justify-center rounded-full text-[13px] font-semibold transition-[background-color,translate] outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                            canSubmit
                              ? "h-[38px] border border-primary-border bg-primary px-4 text-primary-foreground hover:-translate-y-px hover:bg-primary-hover"
                              : "h-[34px] bg-foreground/[0.05] px-3.5 hover:bg-foreground/10",
                          )}
                        >
                          {canSubmit ? "Kumpulkan" : "Lihat"}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

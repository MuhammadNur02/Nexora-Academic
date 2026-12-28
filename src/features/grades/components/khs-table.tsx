"use client";

import {
  RiArrowDownSLine,
  RiArrowUpDownLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiTimeLine,
} from "@remixicon/react";
import {
  createColumnHelper,
  createSortedRowModel,
  rowExpandingFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { cn } from "cn";
import { Fragment, useMemo, useState } from "react";

import { Pill } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatGpa, formatNumber } from "@/lib/format";

import type { KhsPeriod, KhsRow } from "../queries";
import { weightedGpa } from "../utils";

const features = tableFeatures({
  rowSortingFeature,
  rowExpandingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const helper = createColumnHelper<typeof features, KhsRow>();

const score = (v: number | null) => (v == null ? "–" : formatNumber(v));

/** Nilai komponen + tooltip bobot (FR-KHS-03). Komponen belum final ditandai "sementara". */
function ComponentCell({
  value,
  weight,
  provisional,
}: {
  value: number | null;
  weight: number;
  provisional: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className={cn(
            "rounded tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            provisional && "text-muted-foreground",
          )}
        >
          {score(value)}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        Bobot {formatNumber(weight)}%{provisional ? " · nilai sementara" : ""}
      </TooltipContent>
    </Tooltip>
  );
}

const pending = <Pill tone="neutral" label="Menunggu" />;

const columns = helper.columns([
  helper.display({
    id: "expand",
    header: () => <span className="sr-only">Rincian</span>,
    cell: ({ row }) => (
      <button
        type="button"
        onClick={row.getToggleExpandedHandler()}
        aria-expanded={row.getIsExpanded()}
        aria-label={`Rincian nilai ${row.original.courseName}`}
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
      >
        <RiArrowDownSLine
          size={18}
          aria-hidden
          className={cn("transition-transform", row.getIsExpanded() && "rotate-180")}
        />
      </button>
    ),
  }),
  helper.accessor("courseCode", { header: "Kode", sortFn: "alphanumeric" }),
  helper.accessor("courseName", {
    header: "Mata Kuliah",
    sortFn: "alphanumeric",
    cell: (c) => <span className="font-medium">{c.getValue()}</span>,
  }),
  helper.accessor("credits", { header: "SKS" }),
  helper.accessor("assignmentScore", {
    header: "Tugas",
    sortUndefined: "last",
    cell: (c) => (
      <ComponentCell
        value={c.getValue()}
        weight={c.row.original.weights.assignment}
        provisional={!c.row.original.isFinalized}
      />
    ),
  }),
  helper.accessor("midScore", {
    header: "UTS",
    sortUndefined: "last",
    cell: (c) => (
      <ComponentCell
        value={c.getValue()}
        weight={c.row.original.weights.mid}
        provisional={!c.row.original.isFinalized}
      />
    ),
  }),
  helper.accessor("finalScore", {
    header: "UAS",
    sortUndefined: "last",
    cell: (c) => (
      <ComponentCell
        value={c.getValue()}
        weight={c.row.original.weights.final}
        provisional={!c.row.original.isFinalized}
      />
    ),
  }),
  helper.accessor("attendanceScore", {
    header: "Kehadiran",
    sortUndefined: "last",
    cell: (c) => (
      <ComponentCell
        value={c.getValue()}
        weight={c.row.original.weights.attendance}
        provisional={!c.row.original.isFinalized}
      />
    ),
  }),
  helper.accessor("totalScore", {
    header: "Nilai Akhir",
    sortUndefined: "last",
    cell: (c) =>
      c.row.original.isFinalized ? (
        <span className="font-semibold tabular-nums">{score(c.getValue())}</span>
      ) : (
        pending
      ),
  }),
  helper.accessor("letter", {
    header: "Huruf",
    sortUndefined: "last",
    cell: (c) =>
      c.row.original.isFinalized ? <span className="font-bold text-brand">{c.getValue()}</span> : pending,
  }),
  helper.accessor("gradePoint", {
    header: "Bobot",
    sortUndefined: "last",
    cell: (c) =>
      c.row.original.isFinalized ? <span className="tabular-nums">{formatGpa(c.getValue())}</span> : "–",
  }),
  helper.accessor((r) => (r.isFinalized && r.gradePoint != null ? r.gradePoint * r.credits : null), {
    id: "points",
    header: "SKS×Bobot",
    sortUndefined: "last",
    cell: (c) => {
      const v = c.getValue();
      return v == null ? "–" : <span className="tabular-nums">{formatNumber(v)}</span>;
    },
  }),
]);

const numericCols = new Set([
  "credits",
  "assignmentScore",
  "midScore",
  "finalScore",
  "attendanceScore",
  "totalScore",
  "gradePoint",
  "points",
]);

export function KhsTable({ periods, rows }: { periods: KhsPeriod[]; rows: KhsRow[] }) {
  const [periodCode, setPeriodCode] = useState(periods[0]?.code ?? "");
  const data = useMemo(() => rows.filter((r) => r.periodCode === periodCode), [rows, periodCode]);
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (r) => r.enrollmentId,
    getRowCanExpand: () => true,
    initialState: { sorting: [{ id: "courseCode", desc: false }] },
  });

  const period = periods.find((p) => p.code === periodCode);
  const finalized = data.filter((r) => r.isFinalized);
  const ips = weightedGpa(finalized);
  const credits = data.reduce((s, r) => s + r.credits, 0);
  const allPending = data.length > 0 && finalized.length === 0;

  return (
    <section
      aria-labelledby="khs"
      className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 id="khs" className="text-lg font-semibold">
            Kartu Hasil Studi
          </h2>
          <Select value={periodCode} onValueChange={setPeriodCode}>
            <SelectTrigger aria-label="Pilih semester" className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periods.map((p) => (
                <SelectItem key={p.code} value={p.code}>
                  {p.name}
                  {p.isActive ? " (berjalan)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <dl className="flex gap-6 text-right">
          <div>
            <dt className="text-[12px] text-muted-foreground">SKS</dt>
            <dd className="text-2xl font-bold tabular-nums">{credits}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted-foreground">IPS</dt>
            <dd className="text-2xl font-bold tabular-nums">{allPending ? "–" : formatGpa(ips)}</dd>
          </div>
        </dl>
      </div>

      {allPending && (
        <p className="flex items-center gap-2 rounded-2xl bg-surface-muted p-4 text-[14px] text-muted-foreground">
          <RiTimeLine size={18} aria-hidden className="shrink-0" />
          Nilai {period?.name ?? "semester ini"} belum difinalisasi dosen. Komponen nilai di bawah masih
          sementara.
        </p>
      )}

      <div className="-mx-6 overflow-x-auto px-6">
        <table className="w-full min-w-[960px] text-[14px]">
          <caption className="sr-only">Nilai {period?.name}. Klik judul kolom untuk mengurutkan.</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-border">
                {group.headers.map((header) => {
                  const sortable = header.column.getCanSort() && header.column.id !== "expand";
                  const dir = header.column.getIsSorted();
                  const Icon =
                    dir === "asc" ? RiArrowUpLine : dir === "desc" ? RiArrowDownLine : RiArrowUpDownLine;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}
                      className={cn(
                        "px-2 py-3 text-[12px] font-semibold whitespace-nowrap text-muted-foreground",
                        numericCols.has(header.column.id) ? "text-right" : "text-left",
                      )}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "inline-flex items-center gap-1 rounded outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40",
                            dir && "text-foreground",
                          )}
                        >
                          <table.FlexRender header={header} />
                          <Icon size={14} aria-hidden className={cn(!dir && "opacity-40")} />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <Fragment key={row.id}>
                <tr className="border-b border-border last:border-0 hover:bg-accent/50">
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(
                        "px-2 py-2.5",
                        numericCols.has(cell.column.id) ? "text-right" : "text-left",
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
                {row.getIsExpanded() && (
                  <tr className="border-b border-border bg-surface-muted/60">
                    <td colSpan={row.getAllCells().length} className="px-4 py-4">
                      <RowDetail row={row.original} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RowDetail({ row }: { row: KhsRow }) {
  const w = row.weights;
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_auto]">
      <div className="space-y-2">
        <p className="text-[13px] font-semibold">Rincian nilai tugas</p>
        {row.assignments.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Tidak ada tugas pada kelas ini.</p>
        ) : (
          <ul className="space-y-1">
            {row.assignments.map((a) => (
              <li key={a.id} className="flex justify-between gap-4 text-[13px]">
                <span>
                  {a.title}
                  {a.weight !== 1 && (
                    <span className="text-muted-foreground"> · bobot ×{formatNumber(a.weight)}</span>
                  )}
                </span>
                <span className="tabular-nums">
                  {a.score == null ? (
                    <span className="text-muted-foreground">belum dinilai</span>
                  ) : (
                    formatNumber(a.score)
                  )}
                  <span className="text-muted-foreground">/{formatNumber(a.maxScore)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-[12px] text-muted-foreground md:text-right">
        Bobot komponen: Tugas {formatNumber(w.assignment)}% · UTS {formatNumber(w.mid)}% · UAS{" "}
        {formatNumber(w.final)}% · Kehadiran {formatNumber(w.attendance)}%
      </p>
    </div>
  );
}

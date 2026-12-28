"use client";

import { RiCheckDoubleLine, RiDownload2Line, RiSearchLine, RiUserStarLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { downloadCsv, toCsv } from "@/lib/csv";
import { formatDateTime, formatGpa } from "@/lib/format";

import { bulkApproveKrsAction } from "../actions";
import type { Advisee } from "../queries";

type KrsStatus = NonNullable<Advisee["krs"]>["status"];

const STATUS: Record<KrsStatus, { label: string; tone: string; action: string }> = {
  submitted: { label: "Menunggu", tone: "bg-brand-soft text-brand", action: "Tinjau KRS" },
  approved: { label: "Disetujui", tone: "bg-success-soft text-success", action: "Lihat KRS" },
  rejected: { label: "Perlu revisi", tone: "bg-gold text-ink", action: "Lihat catatan" },
  draft: { label: "Draf", tone: "bg-foreground/5 text-muted-foreground", action: "Lihat KRS" },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function metaOf(r: Advisee) {
  if (r.krs?.status === "submitted" && r.krs.submittedAt)
    return `diajukan ${formatDateTime(r.krs.submittedAt)}`;
  if ((r.krs?.status === "approved" || r.krs?.status === "rejected") && r.krs.reviewedAt)
    return `${r.krs.status === "approved" ? "disetujui" : "dikembalikan"} ${formatDateTime(r.krs.reviewedAt)}`;
  if (r.krs?.status === "draft") return "KRS masih draf";
  return r.semester ? `Semester ${r.semester} · belum mengisi KRS` : "Belum mengisi KRS";
}

const GRID = "md:grid-cols-[28px_minmax(0,2.6fr)_80px_64px_96px_124px_132px]";

/** FR-PRW-01/04 — tabel mahasiswa bimbingan: cari, ekspor CSV, persetujuan massal KRS yang diajukan. */
export function AdviseeList({ rows, toolbar }: { rows: Advisee[]; toolbar: ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const q = query.trim().toLowerCase();
  const shown = q ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.nim.includes(q)) : rows;
  const submittable = shown.filter((r) => r.krs?.status === "submitted");
  const allChecked = submittable.length > 0 && submittable.every((r) => r.krs && selected.has(r.krs.id));

  function toggle(id: string, on: boolean) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {toolbar}
        <label className="relative block">
          <span className="sr-only">Cari nama atau NIM</span>
          <RiSearchLine
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau NIM"
            className="h-10 w-[220px] rounded-xl border border-border bg-surface pr-3 pl-10 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20"
          />
        </label>
      </div>

      {submittable.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-3">
          <label className="flex items-center gap-2 text-[14px]">
            <Checkbox
              checked={allChecked}
              onCheckedChange={(c) =>
                setSelected(
                  c === true ? new Set(submittable.flatMap((r) => (r.krs ? [r.krs.id] : []))) : new Set(),
                )
              }
              aria-label="Pilih semua KRS yang diajukan"
            />
            {selected.size ? `${selected.size} KRS dipilih` : `Pilih semua (${submittable.length} menunggu)`}
          </label>
          <Button
            size="sm"
            className="rounded-full"
            disabled={selected.size === 0}
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await bulkApproveKrsAction({ krsIds: [...selected] });
                if (!r.ok) {
                  toast.error(r.error);
                  return;
                }
                setSelected(new Set());
                if (r.data.failed.length) {
                  toast.warning(
                    `${r.data.approved} disetujui, ${r.data.failed.length} gagal: ${r.data.failed[0]?.error ?? ""}`,
                  );
                } else toast.success(`${r.data.approved} KRS disetujui`);
              })
            }
          >
            <RiCheckDoubleLine aria-hidden />
            Setujui terpilih
          </Button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiUserStarLine}
            title={q ? "Tidak ada mahasiswa yang cocok" : "Tidak ada mahasiswa pada filter ini"}
            description={q ? `Tidak ditemukan nama atau NIM “${query.trim()}”.` : undefined}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div
            aria-hidden
            className={cn(
              "hidden gap-4 border-b border-border bg-foreground/[0.02] px-6 py-3 text-[12px] font-semibold text-muted-foreground md:grid",
              GRID,
            )}
          >
            <span />
            <span>Mahasiswa</span>
            <span>Angkatan</span>
            <span>IPK</span>
            <span>SKS diambil</span>
            <span>Status KRS</span>
            <span />
          </div>
          <ul aria-label="Mahasiswa bimbingan" className="divide-y divide-border">
            {shown.map((r) => {
              const st = r.krs ? STATUS[r.krs.status] : null;
              const nameId = `adv-${r.id}`;
              return (
                <li
                  key={r.id}
                  className={cn(
                    "grid grid-cols-[28px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-3.5 md:gap-4 md:px-6",
                    GRID,
                  )}
                >
                  <span className="flex items-center">
                    {r.krs?.status === "submitted" && (
                      <Checkbox
                        checked={selected.has(r.krs.id)}
                        onCheckedChange={(c) => r.krs && toggle(r.krs.id, c === true)}
                        aria-label={`Pilih KRS ${r.name}`}
                      />
                    )}
                  </span>
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand"
                    >
                      {initials(r.name)}
                    </span>
                    <div className="min-w-0">
                      <Link
                        id={nameId}
                        href={`/dosen/perwalian/${r.id}`}
                        className="block truncate text-[14px] font-semibold outline-none hover:underline focus-visible:underline"
                      >
                        {r.name}
                      </Link>
                      <p className="truncate text-[12px] text-muted-foreground">
                        <span className="font-mono">{r.nim}</span> · {metaOf(r)}
                      </p>
                    </div>
                  </div>
                  <dl className="col-start-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] md:contents md:text-[14px]">
                    <div className="flex gap-1 md:block">
                      <dt className="text-muted-foreground md:sr-only">Angkatan</dt>
                      <dd className="tabular-nums">{r.entryYear ?? "—"}</dd>
                    </div>
                    <div className="flex gap-1 md:block">
                      <dt className="text-muted-foreground md:sr-only">IPK</dt>
                      <dd className="font-semibold tabular-nums">{formatGpa(r.ipk)}</dd>
                    </div>
                    <div className="flex gap-1 md:block">
                      <dt className="text-muted-foreground md:sr-only">SKS diambil</dt>
                      <dd className="tabular-nums">
                        {r.krs ? (
                          <>
                            {r.krs.credits} SKS
                            <span className="text-[12px] text-muted-foreground"> / {r.krs.maxCredits}</span>
                          </>
                        ) : (
                          "—"
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="col-start-2 md:col-start-auto">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap",
                        st ? st.tone : "bg-foreground/5 text-muted-foreground",
                      )}
                    >
                      {st ? st.label : "Belum mengisi"}
                    </span>
                  </div>
                  <div className="col-start-2 md:col-start-auto md:text-right">
                    <Button
                      asChild
                      size="sm"
                      variant={r.krs?.status === "submitted" ? "default" : "outline"}
                      className="h-[34px] rounded-full text-[13px] font-semibold"
                    >
                      <Link href={`/dosen/perwalian/${r.id}`} aria-describedby={nameId}>
                        {st ? st.action : "Lihat profil"}
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Ekspor rekap bimbingan (semua baris pada filter aktif) ke CSV. */
export function AdviseeExportButton({ rows, fileName }: { rows: Advisee[]; fileName: string }) {
  function exportCsv() {
    downloadCsv(
      fileName,
      toCsv(
        ["NIM", "Nama", "Angkatan", "Semester", "IPK", "Status KRS", "SKS", "Batas SKS", "Diajukan"],
        rows.map((r) => [
          r.nim,
          r.name,
          r.entryYear ?? "",
          r.semester ?? "",
          r.ipk === null ? "" : formatGpa(r.ipk),
          r.krs ? STATUS[r.krs.status].label : "Belum mengisi",
          r.krs?.credits ?? "",
          r.krs?.maxCredits ?? "",
          r.krs?.submittedAt ? formatDateTime(r.krs.submittedAt) : "",
        ]),
      ),
    );
  }

  return (
    <Button variant="outline" className="rounded-full" onClick={exportCsv} disabled={rows.length === 0}>
      <RiDownload2Line aria-hidden />
      Ekspor rekap
    </Button>
  );
}

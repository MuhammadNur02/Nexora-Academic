import { RiFileList3Line } from "@remixicon/react";
import type { Metadata } from "next";
import Form from "next/form";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { SegmentedLinks } from "@/components/shared/segmented-links";
import { Pill, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminPageHeader, AdminStats } from "@/features/admin";
import { getKrsMonitor, KRS_MONITOR_FILTERS, type KrsMonitorFilter } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Pemantauan KRS" };

const LABEL: Record<KrsMonitorFilter, string> = {
  semua: "Semua",
  submitted: "Menunggu PA",
  rejected: "Perlu revisi",
  approved: "Disetujui",
  draft: "Draf",
  belum: "Belum mengisi",
};

const filterSchema = z.enum(KRS_MONITOR_FILTERS).catch("semua");

const th = "px-4 py-3 font-semibold first:pl-6 last:pr-6";
const td = "px-4 py-3.5 first:pl-6 last:pr-6";

export default async function AdminKrsPage({ searchParams }: PageProps<"/admin/krs">) {
  await requireRole("admin");
  const sp = await searchParams;
  const filter = filterSchema.parse(sp.status);
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const { period, rows, counts } = await getKrsMonitor();

  const needle = q.toLowerCase();
  const shown = rows.filter(
    (r) =>
      (filter === "semua" || r.status === filter) &&
      (!needle || r.name.toLowerCase().includes(needle) || (r.nim ?? "").includes(needle)),
  );
  const qs = (f: KrsMonitorFilter) => {
    const p = new URLSearchParams();
    if (f !== "semua") p.set("status", f);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/admin/krs?${s}` : "/admin/krs";
  };
  const filed = counts.semua - counts.belum - counts.draft;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pemantauan KRS"
        description={
          period
            ? `${period.name}${period.krs_close_at ? ` · masa KRS sampai ${formatDate(period.krs_close_at)}` : ""}`
            : "Belum ada periode aktif."
        }
      />
      <AdminStats
        items={[
          {
            label: "Sudah mengajukan",
            value: `${filed}/${counts.semua}`,
            sub: counts.semua
              ? `${Math.round((filed / counts.semua) * 100)}% mahasiswa`
              : "Belum ada mahasiswa",
          },
          { label: "Menunggu PA", value: counts.submitted, sub: "Perlu ditinjau dosen wali" },
          { label: "Perlu revisi", value: counts.rejected, sub: "Dikembalikan ke mahasiswa" },
          { label: "Belum mengisi", value: counts.belum + counts.draft, sub: `${counts.draft} masih draf` },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks
          label="Filter status KRS"
          items={KRS_MONITOR_FILTERS.map((f) => ({
            label: LABEL[f],
            href: qs(f),
            active: f === filter,
            count: counts[f],
          }))}
        />
        <Form action="/admin/krs" className="flex gap-2">
          {filter !== "semua" && <input type="hidden" name="status" value={filter} />}
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Nama atau NIM"
            aria-label="Cari mahasiswa"
            className="w-56"
          />
          <Button type="submit" variant="secondary">
            Cari
          </Button>
        </Form>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState icon={RiFileList3Line} title="Tidak ada mahasiswa yang cocok" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <caption className="sr-only">
              KRS {period?.name ?? ""} · {LABEL[filter]}
            </caption>
            <thead className="border-b border-border bg-foreground/[0.02] text-[12px] text-muted-foreground">
              <tr>
                <th scope="col" className={th}>
                  Mahasiswa
                </th>
                <th scope="col" className={th}>
                  Prodi · angkatan
                </th>
                <th scope="col" className={th}>
                  Dosen PA
                </th>
                <th scope="col" className={`${th} text-right`}>
                  SKS
                </th>
                <th scope="col" className={th}>
                  Status
                </th>
                <th scope="col" className={th}>
                  Diajukan
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr
                  key={r.studentId}
                  className="border-b border-border transition-colors last:border-0 hover:bg-surface-muted/40"
                >
                  <td className={td}>
                    <p className="font-medium">{r.name}</p>
                    {r.nim && <p className="font-mono text-[12px] text-muted-foreground">{r.nim}</p>}
                  </td>
                  <td className={`${td} text-muted-foreground`}>
                    {[r.program, r.entryYear, r.semester && `smt ${r.semester}`].filter(Boolean).join(" · ")}
                  </td>
                  <td className={td}>
                    {r.advisor ?? <span className="text-destructive">Belum ada dosen PA</span>}
                  </td>
                  <td className={`${td} text-right tabular-nums`}>
                    {r.status === "belum" ? "—" : r.credits}
                  </td>
                  <td className={td}>
                    {r.status === "belum" ? (
                      <Pill tone="neutral" label="Belum mengisi" />
                    ) : (
                      <StatusBadge kind="krs" status={r.status} />
                    )}
                  </td>
                  <td className={`${td} text-[13px] whitespace-nowrap text-muted-foreground tabular-nums`}>
                    {r.submittedAt ? formatDateTime(r.submittedAt) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

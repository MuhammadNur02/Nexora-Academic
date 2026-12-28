import type { Metadata } from "next";

import { AdminPageHeader, AdminStats, PeriodManager } from "@/features/admin";
import { getPeriods } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Periode Akademik" };

/** "13 Des – 17 Jan" (tanpa tahun) untuk rentang ringkas. */
const short = (iso: string) => formatDate(iso).replace(/ \d{4}$/, "");

export default async function AdminPeriodsPage() {
  await requireRole("admin");
  const periods = await getPeriods();
  const active = periods.find((p) => p.is_active);
  const stats = [
    {
      label: "Periode aktif",
      value: active ? active.name.replace(/^Semester /, "") : "—",
      sub: active ? `Sejak ${formatDate(active.start_date)}` : "Belum ada periode aktif",
    },
    {
      label: "Masa perkuliahan",
      value: active ? `${short(active.start_date)} – ${short(active.end_date)}` : "—",
      sub: active ? `Berakhir ${formatDate(active.end_date)}` : undefined,
    },
    {
      label: "Masa KRS",
      value: active ? `${short(active.krs_open_at)} – ${short(active.krs_close_at)}` : "—",
      sub: active ? `Ditutup ${formatDate(active.krs_close_at)}` : undefined,
    },
    {
      label: "Kelas periode aktif",
      value: active?.classes ?? 0,
      sub: `${periods.length} periode tercatat`,
    },
  ];
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Periode Akademik"
        description="Tanggal perkuliahan, masa pengisian KRS, dan periode aktif."
      />
      <AdminStats items={stats} />
      <PeriodManager periods={periods} />
    </div>
  );
}

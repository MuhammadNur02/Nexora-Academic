import type { Metadata } from "next";
import { z } from "zod";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { AdminPageHeader, AdminStats, LegalizationManager } from "@/features/admin";
import { LEGALIZATION_STATUS, LEGALIZATION_STATUSES } from "@/features/legalization";
import { getTranscriptRequests } from "@/features/legalization/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Legalisir Transkrip" };

const filterSchema = z.enum(["semua", ...LEGALIZATION_STATUSES]).catch("semua");

export default async function AdminLegalisirPage({ searchParams }: PageProps<"/admin/legalisir">) {
  await requireRole("admin");
  const { status } = await searchParams;
  const filter = filterSchema.parse(status);
  const all = await getTranscriptRequests();
  const rows = filter === "semua" ? all : all.filter((r) => r.status === filter);
  const count = (s: (typeof LEGALIZATION_STATUSES)[number]) => all.filter((r) => r.status === s).length;
  const copiesActive = all
    .filter((r) => r.status === "diajukan" || r.status === "diproses")
    .reduce((n, r) => n + r.copies, 0);

  const tabs = (["semua", ...LEGALIZATION_STATUSES] as const).map((s) => ({
    label: s === "semua" ? `Semua (${all.length})` : `${LEGALIZATION_STATUS[s].label} (${count(s)})`,
    href: s === "semua" ? "/admin/legalisir" : `/admin/legalisir?status=${s}`,
    active: filter === s,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Legalisir Transkrip"
        description="Permohonan salinan transkrip bertanda tangan dari mahasiswa."
      />
      <AdminStats
        items={[
          { label: "Menunggu", value: count("diajukan"), sub: "Belum diperiksa" },
          { label: "Diproses", value: count("diproses"), sub: `${copiesActive} lembar perlu dicetak` },
          { label: "Siap diambil", value: count("siap"), sub: "Menunggu diambil di loket" },
          { label: "Selesai", value: count("selesai"), sub: `${count("ditolak")} ditolak` },
        ]}
      />
      <SegmentedLinks label="Filter status" items={tabs} />
      <LegalizationManager
        rows={rows}
        emptyTitle={
          filter === "semua"
            ? "Belum ada permohonan legalisir"
            : `Tidak ada permohonan berstatus ${LEGALIZATION_STATUS[filter].label.toLowerCase()}`
        }
      />
    </div>
  );
}

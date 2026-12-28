import { RiBookOpenLine, RiFileTextLine, RiLineChartLine, RiTrophyLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatTile } from "@/components/shared/stat-tile";
import { Button } from "@/components/ui/button";
import { GpaTrendChart, KhsTable } from "@/features/grades";
import { getStudentGrades } from "@/features/grades/queries";
import { graduationPredicate } from "@/features/grades/utils";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "KHS & Nilai" };

export default async function KhsPage() {
  const profile = await requireRole("mahasiswa");
  const g = await getStudentGrades(profile);
  const periodName = new Map(g.periods.map((p) => [p.code, p.name]));
  const points = g.trend.map((t, i) => ({
    label: `Smt ${i + 1}`,
    name: periodName.get(t.periodCode) ?? t.periodCode,
    ips: t.ips,
    ipk: t.ipk,
  }));
  const lastIps = g.trend.at(-1)?.ips ?? null;
  const prevIps = g.trend.at(-2)?.ips ?? null;
  const lastIpsDelta = lastIps != null && prevIps != null ? lastIps - prevIps : null;

  return (
    <div className="space-y-8">
      <PageHeader
        image="perpustakaan"
        title="KHS & Nilai"
        description="Kartu hasil studi per semester. Nilai resmi tampil setelah difinalisasi dosen."
        actions={
          <Button asChild variant="outline">
            <Link href="/mahasiswa/khs/transkrip">
              <RiFileTextLine aria-hidden />
              Transkrip
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 [&>*]:relative [&>*]:overflow-hidden [&>*]:rounded-3xl [&>*]:border [&>*]:border-border [&>*]:bg-card [&>*]:p-5 [&>*]:shadow-card">
        <StatTile
          label="IPK"
          value={g.ipk}
          decimals={2}
          icon={RiTrophyLine}
          tone="gold"
          hint={graduationPredicate(g.ipk) ?? undefined}
          emptyLabel="Belum ada"
        />
        <StatTile
          label="IPS terakhir"
          value={lastIps}
          decimals={2}
          icon={RiLineChartLine}
          tone="navy"
          delta={lastIpsDelta}
          hint={points.at(-1)?.name}
          emptyLabel="Belum ada"
        />
        <StatTile label="SKS lulus" value={g.creditsPassed} icon={RiBookOpenLine} tone="green" />
      </div>

      <section aria-labelledby="tren" className="rounded-3xl border border-border bg-card p-6 shadow-card">
        <h2 id="tren" className="mb-4 text-lg font-semibold">
          Tren IPS & IPK
        </h2>
        <GpaTrendChart points={points} />
      </section>

      {g.periods.length > 0 && <KhsTable periods={g.periods} rows={g.rows} />}
    </div>
  );
}

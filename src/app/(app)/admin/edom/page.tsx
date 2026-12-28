import { RiArrowRightLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { Pill } from "@/components/shared/status-badge";
import { AdminPageHeader, AdminStats } from "@/features/admin";
import { getAcademicRules } from "@/features/academic-rules/queries";
import { EdomOpenToggle, edomPredicate } from "@/features/edom";
import { getEdomOverview, getEdomPeriods } from "@/features/edom/queries";
import { requireRole } from "@/lib/auth";
import { formatGpa } from "@/lib/format";

export const metadata: Metadata = { title: "EDOM" };

const th = "px-4 py-3 font-semibold first:pl-6 last:pr-6";
const td = "px-4 py-3 first:pl-6 last:pr-6";

export default async function AdminEdomPage({ searchParams }: PageProps<"/admin/edom">) {
  await requireRole("admin");
  const { periode } = await searchParams;
  const [periods, rules] = await Promise.all([getEdomPeriods(), getAcademicRules()]);
  const period = periods.find((p) => p.code === periode) ?? periods.find((p) => p.is_active) ?? periods[0];
  if (!period) {
    return <AdminPageHeader title="EDOM" description="Belum ada periode akademik." />;
  }
  const rows = await getEdomOverview(period.id);
  const enrolled = rows.reduce((s, r) => s + r.enrolled, 0);
  const responses = rows.reduce((s, r) => s + r.responses, 0);
  const scored = rows.filter((r) => r.average != null);
  const avg = scored.length ? scored.reduce((s, r) => s + (r.average ?? 0), 0) / scored.length : null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Evaluasi Dosen (EDOM)"
        description={`Kuesioner 10 butir skala 1–5, anonim. Hasil tampil bila responden ≥ ${rules.settings.edomMinResponses} (ubah di Aturan Akademik).`}
        actions={<EdomOpenToggle periodId={period.id} periodName={period.name} open={period.edom_open} />}
      />
      <SegmentedLinks
        label="Pilih periode"
        items={periods.slice(0, 6).map((p) => ({
          label: p.name.replace(/^Semester\s+/i, ""),
          href: `/admin/edom?periode=${p.code}`,
          active: p.id === period.id,
        }))}
      />
      <AdminStats
        items={[
          { label: "Status", value: period.edom_open ? "Dibuka" : "Ditutup", sub: period.name },
          { label: "Responden", value: responses, sub: `dari ${enrolled} peserta kelas` },
          {
            label: "Partisipasi",
            value: enrolled ? `${Math.round((responses / enrolled) * 100)}%` : "–",
            sub: `${rows.filter((r) => r.responses > 0).length} dari ${rows.length} kelas terisi`,
          },
          {
            label: "Rata-rata kampus",
            value: avg == null ? "–" : formatGpa(avg),
            sub: avg == null ? "Belum cukup data" : edomPredicate(avg),
          },
        ]}
      />
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <caption className="sr-only">Rekap EDOM per kelas</caption>
          <thead className="border-b border-border bg-foreground/[0.02] text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className={th}>
                Mata kuliah
              </th>
              <th scope="col" className={th}>
                Dosen
              </th>
              <th scope="col" className={`${th} text-right`}>
                Responden
              </th>
              <th scope="col" className={`${th} text-right`}>
                Rata-rata
              </th>
              <th scope="col" className={th}>
                <span className="sr-only">Detail</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.classId} className="border-b border-border last:border-0 hover:bg-accent/40">
                <td className={td}>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {r.code} · Kelas {r.className}
                  </p>
                </td>
                <td className={`${td} text-[13px]`}>{r.lecturer}</td>
                <td className={`${td} text-right tabular-nums`}>
                  {r.responses}/{r.enrolled}
                </td>
                <td className={`${td} text-right`}>
                  {r.average == null ? (
                    <Pill tone="neutral" label={r.responses ? "Di bawah ambang" : "Belum ada"} />
                  ) : (
                    <span className="font-bold tabular-nums">{formatGpa(r.average)}</span>
                  )}
                </td>
                <td className={`${td} text-right`}>
                  {r.average != null && (
                    <Link
                      href={`/admin/edom/${r.classId}`}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
                    >
                      Detail
                      <span className="sr-only">
                        {" "}
                        EDOM {r.name} kelas {r.className}
                      </span>
                      <RiArrowRightLine size={16} aria-hidden />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-muted-foreground">
                  Belum ada kelas di periode ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

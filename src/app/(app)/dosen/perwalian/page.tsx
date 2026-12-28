import type { Metadata } from "next";

import { SegmentedLinks } from "@/components/shared/segmented-links";
import { AdviseeExportButton, AdviseeList, AdvisingSchedule } from "@/features/advising";
import { getAdvisees, getAdvisingSchedule } from "@/features/advising/queries";
import { parseAdviseeFilter, type AdviseeFilter } from "@/features/advising/rules";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Perwalian" };

const LABEL: Record<AdviseeFilter, string> = {
  semua: "Semua",
  submitted: "Menunggu",
  rejected: "Perlu revisi",
  approved: "Disetujui",
  draft: "Draf",
  belum: "Belum mengisi",
};

export default async function PerwalianPage({ searchParams }: PageProps<"/dosen/perwalian">) {
  const profile = await requireRole("dosen");
  const filter = parseAdviseeFilter((await searchParams).status);
  const [{ rows, counts, period, entryYears, oldestWaiting }, schedule] = await Promise.all([
    getAdvisees(profile.id, filter),
    getAdvisingSchedule(profile.id),
  ]);
  const tabs = (Object.keys(LABEL) as AdviseeFilter[]).map((f) => ({
    label: LABEL[f],
    href: f === "semua" ? "/dosen/perwalian" : `/dosen/perwalian?status=${f}`,
    active: f === filter,
    count: counts[f],
  }));
  const pctApproved = counts.semua > 0 ? Math.round((counts.approved / counts.semua) * 100) : 0;
  const stats = [
    {
      label: "Mahasiswa bimbingan",
      value: counts.semua,
      sub: entryYears
        ? entryYears.min === entryYears.max
          ? `Angkatan ${entryYears.min}`
          : `Angkatan ${entryYears.min}–${entryYears.max}`
        : "Belum ada mahasiswa",
    },
    {
      label: "KRS menunggu",
      value: counts.submitted,
      sub: oldestWaiting ? `Paling lama sejak ${formatDate(oldestWaiting)}` : "Tidak ada antrean",
    },
    { label: "Perlu revisi", value: counts.rejected, sub: "Dikembalikan ke mahasiswa" },
    { label: "Disetujui", value: counts.approved, sub: `${pctApproved}% dari bimbingan` },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          {period && (
            <p className="text-[13px] font-medium text-muted-foreground">
              {period.name}
              {period.krsCloseAt && ` · masa KRS sampai ${formatDate(period.krsCloseAt)}`}
            </p>
          )}
          <h1 className="font-display text-[28px] leading-tight font-semibold md:text-[32px]">
            Perwalian Akademik
          </h1>
          <p className="text-[14px] text-muted-foreground">
            {counts.semua} mahasiswa bimbingan {profile.full_name}
            {profile.study_program_name ? ` · ${profile.study_program_name}` : ""}
          </p>
        </div>
        <AdviseeExportButton rows={rows} fileName={`perwalian-${filter}`} />
      </header>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col gap-1.5 rounded-2xl border border-border bg-surface p-5 shadow-card"
          >
            <dt className="text-[13px] font-medium text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-[28px] leading-none font-semibold tabular-nums">{s.value}</dd>
            <dd className="text-[12px] text-muted-foreground">{s.sub}</dd>
          </div>
        ))}
      </dl>

      <AdvisingSchedule data={schedule} />

      <AdviseeList
        key={filter}
        rows={rows}
        toolbar={<SegmentedLinks label="Filter status KRS" items={tabs} />}
      />
    </div>
  );
}

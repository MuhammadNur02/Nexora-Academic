import {
  RiArrowLeftLine,
  RiBookOpenLine,
  RiDownload2Line,
  RiGraduationCapLine,
  RiScales3Line,
  RiStackLine,
} from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { StatTile } from "@/components/shared/stat-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { KrsReviewActions } from "@/features/advising";
import { getAdviseeDetail } from "@/features/advising/queries";
import { requireRole } from "@/lib/auth";
import { formatClock, formatDateTime, formatGpa } from "@/lib/format";
import { dayLabel } from "@/lib/schedule";

export const metadata: Metadata = { title: "Detail Perwalian" };

export default async function AdviseePage({ params }: PageProps<"/dosen/perwalian/[studentId]">) {
  const { studentId } = await params;
  if (!z.uuid().safeParse(studentId).success) notFound();
  const profile = await requireRole("dosen");
  const { student, krs, ipk, creditsPassed, semesters } = await getAdviseeDetail(studentId, profile.id);
  const lastIps = semesters.at(-1)?.ips ?? null;
  const overLimit = krs ? krs.totalCredits > krs.maxCredits : false;

  const timeline = krs
    ? [
        { label: "KRS dibuat", at: krs.createdAt },
        krs.submittedAt && { label: "Diajukan ke dosen wali", at: krs.submittedAt },
        krs.reviewedAt && {
          label:
            krs.status === "approved"
              ? "Disetujui"
              : krs.status === "rejected"
                ? "Ditolak — perlu revisi"
                : "Ditinjau",
          at: krs.reviewedAt,
          note: krs.reviewNote,
        },
      ].filter((x): x is { label: string; at: string; note?: string | null } => Boolean(x))
    : [];

  return (
    <div className="space-y-6">
      <Link
        href="/dosen/perwalian"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Mahasiswa bimbingan
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">
            {student.nim} · {student.study_programs?.degree} {student.study_programs?.name} · Angkatan{" "}
            {student.entry_year}
          </p>
          <h1 className="text-[30px] font-medium md:text-[34px]">{student.full_name}</h1>
          <p className="text-[14px] text-muted-foreground">
            <a href={`mailto:${student.email}`} className="hover:text-foreground hover:underline">
              {student.email}
            </a>
            {student.phone && ` · ${student.phone}`}
          </p>
        </div>
        {krs?.status === "submitted" && (
          <KrsReviewActions krsId={krs.id} studentName={student.full_name} overLimit={overLimit} />
        )}
        {krs?.status === "approved" && (
          <Button asChild variant="secondary">
            <a href={`/api/krs/${krs.id}/pdf`} download>
              <RiDownload2Line aria-hidden />
              Unduh KRS (PDF)
            </a>
          </Button>
        )}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          <StatTile key="ipk" label="IPK" value={ipk} decimals={2} icon={RiGraduationCapLine} tone="gold" />,
          <StatTile
            key="ips"
            label="IPS terakhir"
            value={lastIps}
            decimals={2}
            icon={RiBookOpenLine}
            tone="navy"
            hint={semesters.at(-1)?.name}
          />,
          <StatTile key="sks" label="SKS lulus" value={creditsPassed} icon={RiStackLine} tone="green" />,
          <StatTile
            key="max"
            label="Batas SKS periode ini"
            value={krs?.maxCredits ?? null}
            icon={RiScales3Line}
            tone="brand"
          />,
        ].map((t) => (
          <div
            key={t.key}
            className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-card"
          >
            {t}
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <SectionCard
          title={krs ? `KRS ${krs.period?.name ?? ""}` : "KRS periode aktif"}
          action={krs ? <StatusBadge kind="krs" status={krs.status} /> : undefined}
        >
          {!krs || krs.items.length === 0 ? (
            <EmptyState size="compact" icon={RiBookOpenLine} title="Mahasiswa belum mengisi KRS" />
          ) : (
            <div className="space-y-3">
              {overLimit && (
                <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
                  Total {krs.totalCredits} SKS melebihi batas {krs.maxCredits} SKS — tolak dan minta revisi.
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[14px]">
                  <caption className="sr-only">Mata kuliah dalam KRS</caption>
                  <thead className="border-b border-border text-[12px] text-muted-foreground">
                    <tr>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Mata kuliah
                      </th>
                      <th scope="col" className="px-3 py-2 text-right font-medium">
                        SKS
                      </th>
                      <th scope="col" className="px-3 py-2 font-medium">
                        Jadwal
                      </th>
                      <th scope="col" className="py-2 pl-3 font-medium">
                        Dosen
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {krs.items.map((i) => (
                      <tr key={`${i.code}-${i.className}`} className="border-b border-border last:border-0">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium">{i.name}</p>
                          <p className="font-mono text-[12px] text-muted-foreground">
                            {i.code} · Kelas {i.className}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{i.credits}</td>
                        <td className="px-3 py-2.5 text-[13px]">
                          {dayLabel[i.day]}, {formatClock(i.startTime)}–{formatClock(i.endTime)}
                          <p className="text-muted-foreground">{i.room}</p>
                        </td>
                        <td className="py-2.5 pl-3 text-[13px]">{i.lecturer ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-semibold">
                      <td className="pt-3 pr-3">Total</td>
                      <td className="px-3 pt-3 text-right tabular-nums">
                        {krs.totalCredits}/{krs.maxCredits}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="Riwayat KRS">
            {timeline.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">Belum ada aktivitas.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-border pl-5">
                {timeline.map((t) => (
                  <li key={t.label} className="relative">
                    <span
                      className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-brand"
                      aria-hidden
                    />
                    <p className="text-[14px] font-medium">{t.label}</p>
                    <p className="text-[12px] text-muted-foreground">{formatDateTime(t.at)}</p>
                    {t.note && (
                      <p className="mt-1 rounded-xl bg-surface-muted px-3 py-2 text-[13px]">“{t.note}”</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
          <SectionCard title="IPS per semester">
            {semesters.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">Belum ada nilai final.</p>
            ) : (
              <ul className="space-y-2 text-[14px]">
                {semesters.map((s) => (
                  <li key={s.code} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">{s.name}</span>
                    <span className="font-semibold tabular-nums">
                      {formatGpa(s.ips)}{" "}
                      <span className="font-normal text-muted-foreground">· {s.credits} SKS</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

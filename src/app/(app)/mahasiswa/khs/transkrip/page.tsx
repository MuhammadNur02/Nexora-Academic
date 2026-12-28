import { RiArrowLeftLine, RiBookOpenLine, RiDownload2Line, RiFileTextLine } from "@remixicon/react";
import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getTranscript } from "@/features/grades/queries";
import { TranscriptRequestPanel } from "@/features/legalization";
import { getMyTranscriptRequests } from "@/features/legalization/queries";
import { requireRole } from "@/lib/auth";
import { formatGpa, formatLongDate } from "@/lib/format";

export const metadata: Metadata = { title: "Transkrip" };

/** Nada pil nilai huruf: A/A- hijau, B+/AB oranye lembut, selebihnya netral (selalu dengan huruf). */
function gradeTone(letter: string | null): string {
  if (letter === "A" || letter === "A-") return "bg-success-soft text-success";
  if (letter === "AB" || letter === "B+") return "bg-brand-soft text-brand";
  return "bg-muted text-muted-foreground";
}

/** "Semester Ganjil 2024/2025" → "Ganjil 2024/2025". */
const shortPeriod = (name: string) => name.replace(/^Semester\s+/i, "");

export default async function TranskripPage() {
  const profile = await requireRole("mahasiswa");
  const [t, requests] = await Promise.all([getTranscript(profile), getMyTranscriptRequests()]);
  const periodName = new Map(t.periods.map((p) => [p.code, p.name]));
  const ipsOf = new Map(t.trend.map((p) => [p.periodCode, p.ips]));
  const groups = [...new Set(t.courses.map((c) => c.periodCode))];
  const semesterNo = new Map(groups.map((code, i) => [code, i + 1]));
  const program = t.student.study_programs;
  const lowest = t.courses.reduce<(typeof t.courses)[number] | null>(
    (min, c) => (min == null || (c.gradePoint ?? 0) < (min.gradePoint ?? 0) ? c : min),
    null,
  );

  const stats = [
    { label: "IPK", value: formatGpa(t.ipk), sub: t.predicate ?? "Belum ada nilai final" },
    {
      label: "SKS lulus",
      value: program ? `${t.totalCredits} / ${program.total_credits}` : String(t.totalCredits),
      sub: program
        ? `${Math.round((t.totalCredits / program.total_credits) * 100)}% dari syarat kelulusan`
        : "SKS dengan nilai lulus",
    },
    {
      label: "Semester berjalan",
      value: profile.current_semester ? String(profile.current_semester) : "–",
      sub: program ? `${program.degree} ${program.name}` : "Semester aktif saat ini",
    },
    {
      label: "Nilai terendah",
      value: lowest?.letter ?? "–",
      sub: lowest
        ? `${lowest.courseName} · Semester ${semesterNo.get(lowest.periodCode) ?? "–"}`
        : "Belum ada nilai final",
    },
  ];

  return (
    <div className="space-y-6">
      <Link
        href="/mahasiswa/khs"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        KHS & Nilai
      </Link>

      <PageHeader
        image="perpustakaan"
        eyebrow={`Data per ${formatLongDate(t.asOf).replace(/^\S+,\s*/, "")}`}
        title="Transkrip Akademik"
        description={[
          t.student.full_name,
          t.student.nim && `NIM ${t.student.nim}`,
          program && `${program.degree} ${program.name}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-muted-foreground">
          Transkrip sementara. Transkrip resmi diterbitkan BAAK dengan tanda tangan dan stempel.
        </p>
        {/* Route handler biasa (bukan navigasi App Router) → <a>, bukan <Link> */}
        <Button asChild className="h-[38px] rounded-full px-4 text-[13px] font-semibold">
          <a href="/api/transkrip" download>
            <RiDownload2Line aria-hidden />
            Unduh PDF
          </a>
        </Button>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="space-y-1.5 rounded-2xl border border-border bg-card p-5 shadow-card">
            <dt className="text-[13px] font-medium text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-[28px] leading-tight font-semibold tabular">{s.value}</dd>
            <dd className="truncate text-[12px] text-muted-foreground">{s.sub}</dd>
          </div>
        ))}
      </dl>

      <TranscriptRequestPanel requests={requests} />

      {t.courses.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState icon={RiFileTextLine} title="Belum ada mata kuliah dengan nilai final" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {groups.map((code) => {
            const rows = t.courses.filter((c) => c.periodCode === code);
            const credits = rows.reduce((n, c) => n + c.credits, 0);
            const ips = ipsOf.get(code);
            const no = semesterNo.get(code) ?? 0;
            return (
              <section
                key={code}
                aria-labelledby={`smt-${code}`}
                className="rounded-3xl border border-border bg-card p-6 shadow-card"
              >
                <div className="flex items-center justify-between gap-3 pb-3">
                  <h2
                    id={`smt-${code}`}
                    className="flex items-center gap-2.5 font-display text-[16px] font-semibold"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <RiBookOpenLine size={16} aria-hidden />
                    </span>
                    Semester {no} · {shortPeriod(periodName.get(code) ?? code)}
                  </h2>
                  <p className="shrink-0 text-[13px] font-semibold tabular">
                    {credits} SKS{ips != null && ` · IPS ${formatGpa(ips)}`}
                  </p>
                </div>
                <ul className="divide-y divide-border">
                  {rows.map((c) => (
                    <li key={c.enrollmentId} className="flex items-center gap-3 py-2.5">
                      <span className="w-14 shrink-0 font-mono text-[12px] font-medium text-muted-foreground">
                        {c.courseCode}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{c.courseName}</span>
                      <span className="shrink-0 text-[13px] text-muted-foreground tabular">
                        {c.credits} SKS
                      </span>
                      <span className="flex w-11 shrink-0 justify-end">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[12px] font-semibold",
                            gradeTone(c.letter),
                          )}
                          aria-label={`Nilai ${c.letter ?? "belum ada"}, bobot ${formatGpa(c.gradePoint)}`}
                        >
                          {c.letter ?? "–"}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <p className="text-[12px] text-muted-foreground">
        Mata kuliah yang diulang dihitung dengan nilai terbaik.
      </p>
    </div>
  );
}

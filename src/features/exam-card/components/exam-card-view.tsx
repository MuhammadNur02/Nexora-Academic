import { RiCheckLine, RiCloseLine, RiDownloadLine, RiIdCardLine } from "@remixicon/react";
import { cn } from "cn";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatClock, formatDate } from "@/lib/format";
import { dayLabel } from "@/lib/schedule";

import type { ExamCardData } from "../queries";
import { EXAM } from "../rules";

export function ExamCardView({ data }: { data: ExamCardData }) {
  const exam = EXAM[data.exam];
  if (data.items.length === 0) {
    return (
      <EmptyState
        icon={RiIdCardLine}
        title="Kartu ujian belum tersedia"
        description="Kartu terbit otomatis setelah KRS periode ini disetujui dosen wali."
      />
    );
  }
  const blocked = data.items.length - data.eligibleCount;
  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <section
        aria-label={`Ringkasan kartu ${exam.short}`}
        className="relative isolate overflow-hidden rounded-3xl bg-inverse p-6 text-inverse-foreground shadow-card"
      >
        <div
          aria-hidden
          className="absolute -top-16 -right-16 -z-10 size-48 rounded-full bg-primary/25 blur-3xl"
        />
        <p className="text-[12px] font-semibold tracking-[0.08em] text-gold uppercase">
          Kartu peserta {exam.short}
        </p>
        <p className="mt-1 text-[13px] text-inverse-foreground/70">{data.period.name}</p>
        <p className="mt-6 font-display text-[22px] leading-tight font-semibold">{data.student.name}</p>
        <p className="mt-1 text-[13px] text-inverse-foreground/70 tabular-nums">
          NIM {data.student.nim ?? "–"}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-4 text-[13px]">
          <div>
            <dt className="text-inverse-foreground/60">No. kartu</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{data.number}</dd>
          </div>
          <div>
            <dt className="text-inverse-foreground/60">Masa ujian</dt>
            <dd className="mt-0.5 font-semibold">
              {data.window
                ? `${formatDate(data.window.start)} – ${formatDate(data.window.end)}`
                : "Lihat kalender"}
            </dd>
          </div>
          <div>
            <dt className="text-inverse-foreground/60">Memenuhi syarat</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">
              {data.eligibleCount}/{data.items.length} mata kuliah
            </dd>
          </div>
          <div>
            <dt className="text-inverse-foreground/60">Syarat hadir</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">≥ {data.minPercent}%</dd>
          </div>
        </dl>
        <Button asChild className="mt-6 w-full">
          <a href={`/api/kartu-ujian?jenis=${data.exam}`} download>
            <RiDownloadLine aria-hidden />
            Unduh kartu (PDF)
          </a>
        </Button>
        {blocked > 0 && (
          <p className="mt-3 text-[12px] leading-relaxed text-inverse-foreground/70">
            {blocked} mata kuliah belum memenuhi syarat kehadiran dan ditandai di kartu. Hubungi dosen
            pengampu bila ada absensi yang perlu dikoreksi.
          </p>
        )}
      </section>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[620px] text-left text-[14px]">
          <caption className="sr-only">Mata kuliah {exam.label}</caption>
          <thead className="border-b border-border bg-foreground/[0.02] text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 pl-6 font-semibold">
                Mata kuliah
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Jadwal (pertemuan {exam.meeting})
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Kehadiran
              </th>
              <th scope="col" className="px-4 py-3 pr-6 font-semibold">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((c) => (
              <tr key={c.classId} className="border-b border-border last:border-0">
                <td className="px-4 py-3 pl-6">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-[12px] text-muted-foreground">
                    {c.code} · Kelas {c.className} · {c.credits} SKS
                  </p>
                </td>
                <td className="px-4 py-3 text-[13px]">
                  <p>
                    {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
                  </p>
                  <p className="text-[12px] text-muted-foreground">{c.room}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <p className={cn("font-bold tabular-nums", !c.eligible && "text-destructive")}>
                    {c.percent === null ? "–" : `${c.percent}%`}
                  </p>
                  <p className="text-[12px] text-muted-foreground tabular-nums">
                    {c.held ? `${c.present}/${c.held} pertemuan` : "Belum ada sesi"}
                  </p>
                </td>
                <td className="px-4 py-3 pr-6">
                  {c.eligible ? (
                    <Pill tone="success" label="Memenuhi syarat" icon={RiCheckLine} />
                  ) : (
                    <Pill tone="danger" label="Tidak memenuhi" icon={RiCloseLine} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

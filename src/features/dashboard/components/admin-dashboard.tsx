import {
  RiArrowRightLine,
  RiBookShelfLine,
  RiCalendarEventLine,
  RiInboxArchiveLine,
  RiFileList3Line,
  RiGraduationCapLine,
  RiPresentationLine,
  RiUserStarLine,
} from "@remixicon/react";

import Link from "next/link";

import { BentoGrid, BentoTile } from "@/components/shared/bento";
import { EmptyState } from "@/components/shared/empty-state";
import { HeroBanner } from "@/components/shared/hero-banner";
import { StatTile } from "@/components/shared/stat-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import { categoryLabel } from "@/features/calendar/rules";
import { formatDate, formatDateTime, formatPercent } from "@/lib/format";

import { getAdminDashboard } from "../queries";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export async function AdminDashboard() {
  const d = await getAdminDashboard();
  const totalKrs = d.krs.krsSubmitted + d.krs.krsApproved + d.krs.krsRejected;
  const rows = [
    { status: "approved", value: d.krs.krsApproved, bar: "bg-success" },
    { status: "submitted", value: d.krs.krsSubmitted, bar: "bg-brand" },
    { status: "rejected", value: d.krs.krsRejected, bar: "bg-gold" },
  ] as const;

  return (
    <div className="space-y-8">
      <HeroBanner
        image="hero-siang"
        eyebrow="Admin Akademik · BAAK"
        title="Ringkasan Akademik"
        description={
          d.period
            ? `${d.period.name} · masa KRS ${formatDate(d.period.krs_open_at)} – ${formatDate(d.period.krs_close_at)}`
            : "Belum ada periode akademik aktif."
        }
      />
      <BentoGrid>
        <BentoTile className="md:col-span-3 lg:col-span-3">
          <StatTile label="Mahasiswa" value={d.students} icon={RiGraduationCapLine} tone="brand" />
        </BentoTile>
        <BentoTile className="md:col-span-3 lg:col-span-3">
          <StatTile label="Dosen" value={d.lecturers} icon={RiUserStarLine} tone="navy" />
        </BentoTile>
        <BentoTile className="md:col-span-3 lg:col-span-3">
          <StatTile label="Mata Kuliah" value={d.courses} icon={RiBookShelfLine} tone="gold" />
        </BentoTile>
        <BentoTile className="md:col-span-3 lg:col-span-3">
          <StatTile label="Kelas Periode Aktif" value={d.classes} icon={RiPresentationLine} tone="green" />
        </BentoTile>

        <BentoTile
          title="Status KRS Periode Aktif"
          icon={RiFileList3Line}
          className="md:col-span-6 lg:col-span-12"
          spotlight={false}
        >
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.status} className="grid grid-cols-[11rem_1fr_3.5rem] items-center gap-4">
                <StatusBadge kind="krs" status={r.status} />
                <span className="h-2.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
                  <span
                    className={`block h-full rounded-full ${r.bar}`}
                    style={{ width: totalKrs ? `${(r.value / totalKrs) * 100}%` : "0%" }}
                  />
                </span>
                <span className="text-right text-[13px] font-semibold tabular">
                  {r.value}
                  <span className="sr-only"> ({totalKrs ? formatPercent(r.value / totalKrs) : "0%"})</span>
                </span>
              </li>
            ))}
          </ul>
        </BentoTile>

        <BentoTile
          title="Antrean Persetujuan KRS"
          icon={RiInboxArchiveLine}
          className="md:col-span-6 lg:col-span-6"
          spotlight={false}
          action={
            <Link
              href="/admin/krs?status=submitted"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
            >
              Buka menu KRS
              <RiArrowRightLine size={14} aria-hidden />
            </Link>
          }
        >
          {d.queue.length === 0 ? (
            <EmptyState size="compact" icon={RiInboxArchiveLine} title="Tidak ada KRS yang menunggu" />
          ) : (
            <ul className="divide-y divide-border">
              {d.queue.map((k) => (
                <li key={k.id} className="flex items-center gap-3 py-2.5">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand"
                  >
                    {initials(k.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{k.name}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      <span className="font-mono">{k.nim}</span>
                      {k.advisor ? ` · PA ${k.advisor}` : " · belum ada dosen PA"}
                    </p>
                  </div>
                  {k.status === "rejected" ? (
                    <StatusBadge kind="krs" status="rejected" />
                  ) : (
                    <div className="text-right">
                      <p className="text-[13px] font-semibold tabular-nums">{k.credits} SKS</p>
                      {k.submittedAt && (
                        <p className="text-[11px] text-muted-foreground">{formatDateTime(k.submittedAt)}</p>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </BentoTile>

        <BentoTile
          title="Agenda Akademik"
          icon={RiCalendarEventLine}
          className="md:col-span-6 lg:col-span-6"
          spotlight={false}
          action={
            <Link
              href="/kalender"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
            >
              Buka kalender
              <RiArrowRightLine size={14} aria-hidden />
            </Link>
          }
        >
          {d.agenda.length === 0 ? (
            <EmptyState size="compact" icon={RiCalendarEventLine} title="Belum ada agenda mendatang" />
          ) : (
            <ul className="divide-y divide-border">
              {d.agenda.map((e) => {
                const ongoing = e.starts_on <= d.today;
                const [, m, day] = e.starts_on.split("-");
                return (
                  <li key={e.id} className="flex items-center gap-3.5 py-2">
                    <span
                      className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-xl ${ongoing ? "bg-brand-soft text-brand" : "bg-foreground/5 text-foreground"}`}
                    >
                      <span className="text-[16px] leading-none font-bold tabular-nums">{Number(day)}</span>
                      <span className="text-[10px] font-semibold uppercase">{MONTHS[Number(m) - 1]}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold">{e.title}</p>
                      <p className="text-[12px] text-muted-foreground">
                        {categoryLabel[e.category]}
                        {e.ends_on !== e.starts_on && ` · s.d. ${formatDate(`${e.ends_on}T12:00:00+07:00`)}`}
                        {ongoing && " · sedang berlangsung"}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </BentoTile>
      </BentoGrid>
    </div>
  );
}

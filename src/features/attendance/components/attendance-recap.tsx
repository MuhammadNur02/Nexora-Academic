import {
  RiErrorWarningLine,
  RiInformationLine,
  RiQrScan2Line,
  RiShieldCheckLine,
  RiTimerLine,
} from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { courseToneMap } from "@/lib/course-colors";
import { formatTime } from "@/lib/format";

import type { ClassAttendance, MeetingCell } from "../queries";

/** Hadir dibuat lembut agar ketidakhadiran menonjol; tiap status juga diberi huruf (bukan warna saja). */
const cellStyle: Record<NonNullable<MeetingCell["state"]>, { cls: string; label: string; short: string }> = {
  hadir: { cls: "bg-success-soft text-success", label: "Hadir", short: "" },
  izin: { cls: "bg-info text-white", label: "Izin", short: "I" },
  sakit: { cls: "bg-course-4 text-white", label: "Sakit", short: "S" },
  alpha: { cls: "bg-destructive text-white", label: "Alpa", short: "A" },
  open: { cls: "bg-gold text-ink animate-pulse", label: "Sesi dibuka", short: "•" },
  pending: { cls: "bg-surface-muted text-muted-foreground", label: "Menunggu", short: "?" },
};

const LEGEND = [
  { key: "hadir", label: "Hadir", swatch: "bg-success" },
  { key: "izin", label: "Izin", swatch: "bg-info" },
  { key: "sakit", label: "Sakit", swatch: "bg-course-4" },
  { key: "alpha", label: "Alpa", swatch: "bg-destructive" },
] as const;

type OpenSession = {
  sessionId: string;
  classLabel: string;
  meeting: number;
  topic: string | null;
  expiresAt: string;
  checkedIn: boolean;
};

export function AttendanceRecap({
  classes,
  openSessions,
  minPercent,
}: {
  classes: ClassAttendance[];
  openSessions: OpenSession[];
  /** Minimal kehadiran UAS (%) dari pengaturan BAAK. */
  minPercent: number;
}) {
  const pendingCheckIns = openSessions.filter((s) => !s.checkedIn);
  const toneOf = courseToneMap(classes.map((c) => c.courseCode));
  const totals = classes.reduce(
    (t, c) => ({
      held: t.held + c.held,
      hadir: t.hadir + c.counts.hadir,
      izin: t.izin + c.counts.izin,
      sakit: t.sakit + c.counts.sakit,
      alpha: t.alpha + c.counts.alpha,
    }),
    { held: 0, hadir: 0, izin: 0, sakit: 0, alpha: 0 },
  );

  return (
    <div className="space-y-6">
      {pendingCheckIns.length > 0 && (
        <section
          aria-label="Sesi absensi dibuka"
          className="flex flex-col gap-4 rounded-3xl border border-gold/40 bg-gold/10 p-5 sm:flex-row sm:items-center"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
            <RiTimerLine size={24} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Absensi sedang dibuka</p>
            <ul className="text-[14px] text-muted-foreground">
              {pendingCheckIns.map((s) => (
                <li key={s.sessionId}>
                  {s.classLabel} · Pertemuan {s.meeting} · s.d. {formatTime(s.expiresAt)} WIB
                </li>
              ))}
            </ul>
          </div>
          <Link href="/mahasiswa/absensi/check-in" className={buttonVariants({ size: "lg" })}>
            <RiQrScan2Line aria-hidden />
            Check-in sekarang
          </Link>
        </section>
      )}

      {classes.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiQrScan2Line}
            title="Belum ada kelas aktif"
            description="Rekap kehadiran muncul setelah KRS disetujui."
          />
        </div>
      ) : (
        <ul className="grid gap-[18px] lg:grid-cols-2">
          {classes.map((c) => {
            const low = c.percent != null && c.percent < minPercent;
            const remaining = c.meetings.filter((m) => m.state == null).length;
            return (
              <li
                key={c.classId}
                className="relative space-y-3.5 overflow-hidden rounded-2xl border border-border bg-card py-5 pr-[22px] pb-[18px] pl-[26px] shadow-card"
              >
                <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", toneOf(c.courseCode).dot)} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-[16px] font-bold">{c.courseName}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {c.courseCode} · Kelas {c.className} · {c.held} pertemuan selesai
                    </p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span
                      className={cn(
                        "block font-display text-[28px] leading-none font-semibold tabular",
                        low ? "text-destructive" : "text-foreground",
                      )}
                    >
                      {c.percent == null ? "–" : `${c.percent}%`}
                    </span>
                    <span className="text-[11px] text-muted-foreground">kehadiran</span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <ol className="grid grid-cols-8 gap-1 sm:grid-cols-16" aria-label="Kehadiran per pertemuan">
                    {c.meetings.map((m) => {
                      const s = m.state ? cellStyle[m.state] : null;
                      return (
                        <li
                          key={m.meeting}
                          title={`Pertemuan ${m.meeting}: ${s?.label ?? "Belum diadakan"}`}
                          className={cn(
                            "flex h-[30px] items-center justify-center rounded-lg text-[10px] font-bold",
                            s ? s.cls : "border border-border-strong bg-card",
                          )}
                        >
                          {s && s.short && <span aria-hidden>{s.short}</span>}
                          <span className="sr-only">
                            Pertemuan {m.meeting}: {s?.label ?? "belum diadakan"}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                  <p aria-hidden className="flex justify-between text-[11px] text-subtle-foreground">
                    <span>P1</span>
                    <span>{remaining > 0 ? `Sisa ${remaining} pertemuan` : "P16"}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                  <dl className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px]">
                    {LEGEND.map((l) => (
                      <div key={l.key} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn("size-2 rounded-[2px]", l.swatch)} />
                        <dt className="text-muted-foreground">{l.label}</dt>
                        <dd
                          className={cn(
                            "font-bold tabular",
                            c.counts[l.key] === 0 ? "text-subtle-foreground" : "text-foreground",
                          )}
                        >
                          {c.counts[l.key]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {c.percent != null && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-[5px] rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        low ? "bg-danger-soft text-destructive" : "bg-success-soft text-success",
                      )}
                    >
                      {low ? (
                        <RiErrorWarningLine size={13} aria-hidden />
                      ) : (
                        <RiShieldCheckLine size={13} aria-hidden />
                      )}
                      {low ? `Di bawah ${minPercent}%, berisiko tidak ikut UAS` : "Syarat UAS terpenuhi"}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
          <li className="space-y-3.5 rounded-2xl border border-white/8 bg-ink px-6 py-5 text-white shadow-card dark:border-white/10">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[16px] font-bold">Ringkasan Semester</p>
                <p className="text-[13px] text-white/60">
                  {classes.length} mata kuliah · {totals.held} pertemuan tercatat
                </p>
              </div>
              <p className="shrink-0 text-right">
                <span className="block font-display text-[28px] leading-none font-semibold tabular">
                  {totals.held ? `${Math.round(((totals.held - totals.alpha) / totals.held) * 100)}%` : "–"}
                </span>
                <span className="text-[11px] text-white/60">tanpa alpa</span>
              </p>
            </div>
            {totals.held > 0 && (
              <div aria-hidden className="flex h-2.5 gap-[3px] overflow-hidden rounded-[4px] bg-white/10">
                {LEGEND.filter((l) => totals[l.key] > 0).map((l) => (
                  <span
                    key={l.key}
                    className={cn("h-full rounded-[4px]", l.swatch)}
                    style={{ width: `${(totals[l.key] / totals.held) * 100}%` }}
                  />
                ))}
              </div>
            )}
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LEGEND.map((l) => (
                <div key={l.key} className="space-y-0.5 rounded-xl bg-white/6 px-2.5 py-2">
                  <dt className="flex items-center gap-1.5 text-[11px] text-white/70">
                    <span aria-hidden className={cn("size-2 rounded-[2px]", l.swatch)} />
                    {l.label}
                  </dt>
                  <dd className="text-[16px] font-bold tabular">{totals[l.key]}</dd>
                </div>
              ))}
            </dl>
            <p className="flex items-center gap-1.5 text-[12px] text-white/70">
              <RiInformationLine size={13} aria-hidden className="text-gold" />
              Minimal kehadiran {minPercent}% per mata kuliah untuk mengikuti UAS.
            </p>
          </li>
        </ul>
      )}
    </div>
  );
}

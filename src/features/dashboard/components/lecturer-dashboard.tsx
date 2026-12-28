import {
  RiArrowRightLine,
  RiBarChartHorizontalLine,
  RiCalendarEventLine,
  RiFileEditLine,
  RiGroupLine,
  RiMapPin2Line,
  RiPresentationLine,
  RiQrCodeLine,
  RiUserStarLine,
} from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { AnimatedList } from "@/components/reactbits/animated-list";
import { BlurText } from "@/components/reactbits/blur-text";
import { BentoGrid, BentoTile } from "@/components/shared/bento";
import { EmptyState } from "@/components/shared/empty-state";
import { HeroBanner } from "@/components/shared/hero-banner";
import { StatTile } from "@/components/shared/stat-tile";
import { Pill } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import type { CurrentProfile } from "@/lib/auth";
import { formatClock, formatDateTime, greeting } from "@/lib/format";
import { greetingName } from "@/lib/names";
import { dayLabel } from "@/lib/schedule";

import { getLecturerDashboard } from "../queries";

const ATTENDANCE_MIN = 75;

export async function LecturerDashboard({ profile }: { profile: CurrentProfile }) {
  const d = await getLecturerDashboard(profile);

  return (
    <div className="space-y-8">
      <HeroBanner
        image="mahasiswa-diskusi"
        eyebrow={[profile.nidn ? `NIDN ${profile.nidn}` : null, profile.study_program_name]
          .filter(Boolean)
          .join(" · ")}
        title={
          <BlurText as="span" text={`${greeting()}, ${greetingName(profile.full_name, profile.nickname)}.`} />
        }
        description={d.period ? `Ringkasan mengajar ${d.period.name}.` : "Belum ada periode akademik aktif."}
      />

      <BentoGrid>
        <BentoTile className="md:col-span-2 lg:col-span-3">
          <StatTile label="Kelas Diampu" value={d.classes.length} icon={RiPresentationLine} tone="brand" />
        </BentoTile>
        <BentoTile className="md:col-span-2 lg:col-span-3">
          <StatTile label="Total Mahasiswa" value={d.studentCount} icon={RiGroupLine} tone="navy" />
        </BentoTile>
        <BentoTile className="md:col-span-2 lg:col-span-3">
          <StatTile
            label="Tugas Belum Dinilai"
            value={d.ungraded}
            icon={RiFileEditLine}
            tone="gold"
            hint={
              d.ungraded > 0 ? (
                <Pill tone="warning" label="Perlu dinilai" />
              ) : (
                <span>Semua sudah dinilai</span>
              )
            }
          />
        </BentoTile>
        <BentoTile className="md:col-span-6 lg:col-span-3">
          <StatTile
            label="KRS Menunggu"
            value={d.pendingKrs.length}
            icon={RiUserStarLine}
            tone="green"
            hint={<span>Mahasiswa perwalian</span>}
          />
        </BentoTile>

        <BentoTile
          title="Mengajar Hari Ini"
          icon={RiCalendarEventLine}
          className="md:col-span-6 lg:col-span-5"
        >
          {d.today.length === 0 ? (
            <EmptyState
              size="compact"
              icon={RiCalendarEventLine}
              title="Tidak ada jadwal mengajar hari ini"
            />
          ) : (
            <ul className="space-y-2">
              {d.today.map((c) => {
                const open = d.openSessions.get(c.id);
                return (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-muted p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{c.courses?.name}</p>
                      <p className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-muted-foreground">
                        <span className="tabular">
                          {formatClock(c.start_time)}–{formatClock(c.end_time)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <RiMapPin2Line size={14} aria-hidden /> {c.room}
                        </span>
                        <span>Kelas {c.class_name}</span>
                      </p>
                    </div>
                    <Button asChild size="sm" variant={open ? "default" : "secondary"}>
                      <Link
                        href={open ? `/dosen/kelas/${c.id}/absensi/${open}` : `/dosen/kelas/${c.id}/absensi`}
                      >
                        <RiQrCodeLine aria-hidden />
                        {open ? "Tampilkan QR" : "Buka absensi"}
                        <span className="sr-only"> {c.courses?.name}</span>
                      </Link>
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </BentoTile>

        <BentoTile title="KRS Perlu Ditinjau" icon={RiUserStarLine} className="md:col-span-6 lg:col-span-7">
          {d.pendingKrs.length === 0 ? (
            <EmptyState size="compact" icon={RiUserStarLine} title="Tidak ada KRS yang menunggu" />
          ) : (
            <>
              <AnimatedList className="gap-1">
                {d.pendingKrs.map((k) => (
                  <Link
                    key={k.id}
                    href={`/dosen/perwalian/${k.student_id}`}
                    className="flex items-center gap-3 rounded-2xl p-3 transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                  >
                    <UserAvatar name={k.student.full_name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{k.student.full_name}</p>
                      <p className="text-[13px] text-muted-foreground tabular">{k.student.nim}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-semibold tabular">{k.total_credits} SKS</p>
                      {k.submitted_at && (
                        <time dateTime={k.submitted_at} className="text-[11px] text-subtle-foreground">
                          {formatDateTime(k.submitted_at)}
                        </time>
                      )}
                    </div>
                  </Link>
                ))}
              </AnimatedList>
              <Link
                href="/dosen/perwalian?status=submitted"
                className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
              >
                Tinjau semua <RiArrowRightLine size={14} aria-hidden />
              </Link>
            </>
          )}
        </BentoTile>

        <BentoTile title="Perlu Dinilai" icon={RiFileEditLine} className="md:col-span-6 lg:col-span-5">
          {d.ungradedByAssignment.length === 0 ? (
            <EmptyState size="compact" icon={RiFileEditLine} title="Tidak ada pengumpulan yang menunggu" />
          ) : (
            <ul className="space-y-1">
              {d.ungradedByAssignment.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/dosen/kelas/${a.classId}/tugas/${a.id}`}
                    className="flex items-center gap-3 rounded-2xl p-3 transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{a.title}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{a.course}</p>
                    </div>
                    <Pill tone="warning" label={`${a.count} belum`} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </BentoTile>

        <BentoTile
          title="Rata-rata Kehadiran per Kelas"
          icon={RiBarChartHorizontalLine}
          className="md:col-span-6 lg:col-span-7"
        >
          <AttendanceBars rows={d.attendanceByClass} />
        </BentoTile>

        <BentoTile
          title="Kelas Semester Ini"
          icon={RiPresentationLine}
          className="md:col-span-6 lg:col-span-12"
          spotlight={false}
        >
          {d.classes.length === 0 ? (
            <EmptyState size="compact" icon={RiPresentationLine} title="Belum ada kelas diampu" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {d.classes.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/dosen/kelas/${c.id}`}
                    className="block h-full rounded-2xl border border-border p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{c.courses?.name}</p>
                        <p className="text-[13px] text-muted-foreground">
                          {c.courses?.code} · Kelas {c.class_name} · {c.courses?.credits} SKS
                        </p>
                      </div>
                      <Pill tone="brand" label={`${c.students} mhs`} />
                    </div>
                    <p className="mt-3 text-[13px] text-muted-foreground tabular">
                      {dayLabel[c.day]}, {formatClock(c.start_time)}–{formatClock(c.end_time)} · {c.room}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </BentoTile>
      </BentoGrid>
    </div>
  );
}

/**
 * Bar horizontal satu seri (satu warna; kelas di bawah ambang memakai warna status + teks),
 * label nilai langsung di ujung bar, garis ambang 75%. Tabel tersembunyi untuk pembaca layar.
 */
function AttendanceBars({
  rows,
}: {
  rows: { classId: string; label: string; name: string; percent: number | null; sessions: number }[];
}) {
  const data = rows.filter((r) => r.percent !== null);
  if (data.length === 0) {
    return (
      <EmptyState
        size="compact"
        icon={RiBarChartHorizontalLine}
        title="Belum ada sesi absensi yang ditutup"
      />
    );
  }
  return (
    <figure className="space-y-3">
      <ul className="space-y-3" aria-hidden>
        {data.map((r) => {
          const pct = r.percent ?? 0;
          const low = pct < ATTENDANCE_MIN;
          return (
            <li
              key={r.classId}
              className="grid grid-cols-[88px_1fr_auto] items-center gap-3"
              title={`${r.name}: ${pct}% dari ${r.sessions} sesi`}
            >
              <span className="truncate font-mono text-[12px] text-muted-foreground">{r.label}</span>
              <div className="relative h-5 rounded-full bg-surface-muted">
                <div
                  className={cn("absolute inset-y-0 left-0 rounded-full", low ? "bg-warning" : "bg-gold")}
                  style={{ width: `${pct}%` }}
                />
                <span
                  className="absolute -inset-y-1 border-l-2 border-dashed border-foreground/70"
                  style={{ left: `${ATTENDANCE_MIN}%` }}
                />
              </div>
              <span className="min-w-[3.5ch] text-right text-[12px] font-semibold text-foreground tabular-nums">
                {pct}%{low && <span className="font-normal text-muted-foreground"> · di bawah batas</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <figcaption className="text-[12px] text-muted-foreground">
        Persentase hadir/izin/sakit dari sesi yang sudah ditutup. Garis putus-putus = batas minimal{" "}
        {ATTENDANCE_MIN}%.
      </figcaption>
      <table className="sr-only">
        <caption>Rata-rata kehadiran per kelas</caption>
        <thead>
          <tr>
            <th scope="col">Kelas</th>
            <th scope="col">Kehadiran</th>
            <th scope="col">Sesi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr key={r.classId}>
              <th scope="row">
                {r.name} ({r.label})
              </th>
              <td>{r.percent}%</td>
              <td>{r.sessions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

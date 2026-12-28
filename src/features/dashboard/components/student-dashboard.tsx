import {
  RiArrowRightLine,
  RiBarChartBoxLine,
  RiCalendarEventLine,
  RiCalendarScheduleLine,
  RiErrorWarningLine,
  RiFileList3Line,
  RiGraduationCapLine,
  RiMapPin2Line,
  RiMegaphoneLine,
  RiPushpin2Fill,
  RiQrScan2Line,
  RiTaskLine,
  RiTrophyLine,
  RiUser3Line,
  RiUserFollowLine,
} from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";
import { type CSSProperties, Suspense, type ReactNode } from "react";

import { BentoTile } from "@/components/shared/bento";
import { CountUp } from "@/components/reactbits/count-up";
import { EmptyState } from "@/components/shared/empty-state";
import { HeroCarousel, type HeroSlide } from "@/components/shared/hero-carousel";
import { ProgressRing } from "@/components/shared/progress-ring";
import { InView } from "@/components/shared/in-view";
import { inverseTileClass, StatTile } from "@/components/shared/stat-tile";
import { Pill, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CurrentProfile } from "@/lib/auth";
import { courseToneMap } from "@/lib/course-colors";
import { formatClock, formatDate, formatDateTime, formatGpa, formatLongDate, greeting } from "@/lib/format";
import { dayLabel, semesterWeek } from "@/lib/schedule";
import { markdownToPlain } from "@/lib/text";

import {
  getActivePeriod,
  getAnnouncementTile,
  getAttendanceTile,
  getDeadlineTile,
  getEnrolledCourseCodes,
  getGpaTile,
  getKrsTile,
  getTodayTile,
} from "../student-queries";

const TOTAL_WEEKS = 16;
const SHORT_DAY = {
  senin: "Sen",
  selasa: "Sel",
  rabu: "Rab",
  kamis: "Kam",
  jumat: "Jum",
  sabtu: "Sab",
} as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-28" → "28 Des" (tanggal kalender, tanpa zona waktu). */
function shortDate(iso: string) {
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;
}

/* ------------------------------------------------------------------ kerangka */

function TileSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-3xl border border-border bg-card p-6 shadow-card", className)} aria-hidden>
      <Skeleton className="h-5 w-32 rounded-lg" />
      <Skeleton className="mt-6 h-12 w-24 rounded-xl" />
      <Skeleton className="mt-3 h-4 w-40 rounded-lg" />
    </div>
  );
}

function Tile({ children, className }: { children: ReactNode; className?: string }) {
  return <Suspense fallback={<TileSkeleton className={className} />}>{children}</Suspense>;
}

function TileLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg text-[13px] font-semibold text-foreground outline-none hover:text-brand focus-visible:ring-4 focus-visible:ring-ring/20"
    >
      {children}
      <RiArrowRightLine size={14} aria-hidden />
    </Link>
  );
}

/* ------------------------------------------------------------------ halaman */

export async function StudentDashboard({ profile }: { profile: CurrentProfile }) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<GreetingHero profile={profile} periodName={null} />}>
        <Hero profile={profile} />
      </Suspense>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Tile>
          <IpkTile profile={profile} />
        </Tile>
        <Tile>
          <IpsTile profile={profile} />
        </Tile>
        <Tile>
          <SksTile profile={profile} />
        </Tile>
        <Tile>
          <KrsTile profile={profile} />
        </Tile>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,638fr)_minmax(0,452fr)]">
        <Tile className="min-h-[480px]">
          <ScheduleTile profile={profile} />
        </Tile>
        <div className="flex min-w-0 flex-col gap-5">
          <Tile className="min-h-[300px]">
            <DeadlineTile profile={profile} />
          </Tile>
          <Tile>
            <AttendanceTile profile={profile} />
          </Tile>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,638fr)_minmax(0,452fr)]">
        <Tile className="min-h-[400px]">
          <AnnouncementTile />
        </Tile>
        <Tile className="min-h-[400px]">
          <TrendTile profile={profile} />
        </Tile>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

function greetingName(profile: CurrentProfile) {
  return profile.nickname?.trim() || (profile.full_name.split(" ")[0] ?? profile.full_name);
}

function heroEyebrow(profile: CurrentProfile) {
  return [
    formatLongDate(),
    profile.study_program_name,
    profile.current_semester ? `Semester ${profile.current_semester}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const heroButton = "h-10 rounded-xl bg-white px-[18px] text-[15px] font-medium text-ink hover:bg-white/90";

function checkInAction() {
  return (
    <Button asChild variant="secondary" className={heroButton}>
      <Link href="/mahasiswa/absensi/check-in">
        <RiQrScan2Line aria-hidden />
        Check-in absensi
      </Link>
    </Button>
  );
}

function greetingSlide(profile: CurrentProfile, periodName: string | null): HeroSlide {
  return {
    id: "salam",
    image: "ruang-kelas",
    eyebrow: heroEyebrow(profile),
    title: `${greeting()}, ${greetingName(profile)}.`,
    description: periodName ? `Ringkasan akademik ${periodName}.` : "Belum ada periode akademik aktif.",
    action: checkInAction(),
  };
}

/** Fallback saat data sorotan dimuat: hanya slide salam. */
function GreetingHero({ profile, periodName }: { profile: CurrentProfile; periodName: string | null }) {
  return <HeroCarousel slides={[greetingSlide(profile, periodName)]} />;
}

/** Sorotan dari data nyata: salam, tenggat terdekat, status KRS, dan minggu perkuliahan. */
async function Hero({ profile }: { profile: CurrentProfile }) {
  const [period, deadlines, krs] = await Promise.all([
    getActivePeriod(),
    getDeadlineTile(profile),
    getKrsTile(profile),
  ]);
  const slides: HeroSlide[] = [greetingSlide(profile, period?.name ?? null)];

  const next = deadlines.items[0];
  if (next) {
    slides.push({
      id: "tenggat",
      image: "perpustakaan",
      eyebrow: `Tenggat terdekat · ${next.dueLabel}`,
      title: next.title,
      description: `${next.course} · ${next.className} — ${formatDateTime(next.dueAt)} WIB`,
      action: (
        <Button asChild variant="secondary" className={heroButton}>
          <Link href={`/mahasiswa/tugas/${next.id}`}>
            <RiTaskLine aria-hidden />
            Buka tugas
          </Link>
        </Button>
      ),
    });
  }

  if (krs.period) {
    const status = krs.krs?.status;
    slides.push({
      id: "krs",
      image: "mahasiswa-diskusi",
      eyebrow: `KRS ${krs.period.name}`,
      title:
        status === "approved"
          ? `${krs.krs?.total_credits} SKS disetujui dosen wali.`
          : status === "submitted"
            ? "KRS menunggu persetujuan."
            : status === "rejected"
              ? "KRS perlu direvisi."
              : krs.krsOpen
                ? "Masa KRS sedang dibuka."
                : "Belum ada KRS semester ini.",
      description: krs.krsOpen
        ? `Dibuka hingga ${formatDateTime(krs.period.krs_close_at)} WIB.`
        : `Masa KRS: ${formatDate(krs.period.krs_open_at)} – ${formatDate(krs.period.krs_close_at)}.`,
      action: (
        <Button asChild variant="secondary" className={heroButton}>
          <Link href="/mahasiswa/krs">
            <RiFileList3Line aria-hidden />
            Buka halaman KRS
          </Link>
        </Button>
      ),
    });
  }

  // nowMs dihitung di query (render tetap murni)
  const week = period ? semesterWeek(period.start_date, deadlines.nowMs, TOTAL_WEEKS) : null;
  if (period && week !== null) {
    const toUas = TOTAL_WEEKS - week;
    slides.push({
      id: "minggu",
      image: "kampus-malam",
      eyebrow: period.name,
      title: `Minggu ke-${week} dari ${TOTAL_WEEKS}.`,
      description:
        toUas > 0 ? `UAS ${toUas} minggu lagi, di pertemuan ke-16.` : "Pekan UAS sedang berlangsung.",
      action: (
        <Button asChild variant="secondary" className={heroButton}>
          <Link href="/kalender">
            <RiCalendarScheduleLine aria-hidden />
            Kalender akademik
          </Link>
        </Button>
      ),
    });
  }

  return <HeroCarousel slides={slides} />;
}

/* ------------------------------------------------------------------ tile angka */

async function IpkTile({ profile }: { profile: CurrentProfile }) {
  const d = await getGpaTile(profile);
  return (
    <BentoTile spotlight={false} className={inverseTileClass}>
      <StatTile
        label="IPK Kumulatif"
        value={d.ipk}
        decimals={2}
        icon={RiTrophyLine}
        tone="inverse"
        hint={<span>{d.credits.passed} SKS lulus</span>}
        emptyLabel="Belum ada"
      />
    </BentoTile>
  );
}

async function IpsTile({ profile }: { profile: CurrentProfile }) {
  const d = await getGpaTile(profile);
  return (
    <BentoTile>
      <StatTile
        label="IPS Terakhir"
        value={d.lastIps}
        decimals={2}
        icon={RiBarChartBoxLine}
        tone="brand"
        hint={d.lastSemesterName ? <span>{d.lastSemesterName}</span> : null}
        emptyLabel="Belum ada"
      />
    </BentoTile>
  );
}

async function SksTile({ profile }: { profile: CurrentProfile }) {
  const d = await getGpaTile(profile);
  const pct = Math.round(d.credits.ratio * 100);
  return (
    <BentoTile>
      <div className="flex h-full min-h-[157px] flex-col justify-between gap-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-muted-foreground">Progres SKS</span>
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand">
            <RiGraduationCapLine size={20} aria-hidden />
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-1.5">
            <p className="font-display text-[40px] leading-none font-semibold tracking-[-0.035em] tabular-nums">
              <CountUp value={d.credits.passed} duration={1.1} />
              <span className="text-[18px] tracking-normal text-muted-foreground"> / {d.credits.total}</span>
            </p>
            <p className="text-[13px] text-muted-foreground">Sisa {d.credits.remaining} SKS</p>
          </div>
          <ProgressRing
            value={d.credits.ratio}
            size={78}
            stroke={8}
            indicatorClassName="stroke-gold"
            label={`${d.credits.passed} dari ${d.credits.total} SKS kurikulum lulus`}
          >
            <CountUp value={pct} suffix="%" duration={1.1} className="text-[16px] font-bold" />
          </ProgressRing>
        </div>
      </div>
    </BentoTile>
  );
}

async function KrsTile({ profile }: { profile: CurrentProfile }) {
  const d = await getKrsTile(profile);
  const cta =
    d.krs?.status === "rejected"
      ? "Revisi KRS"
      : d.krs?.status === "draft"
        ? "Lanjutkan KRS"
        : !d.krs && d.krsOpen
          ? "Isi KRS"
          : "Lihat KRS";
  return (
    <BentoTile>
      <div className="flex h-full min-h-[157px] flex-col justify-between gap-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-muted-foreground">KRS Semester Ini</span>
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <RiFileList3Line size={20} aria-hidden />
          </span>
        </div>
        {d.krs ? (
          <div className="space-y-3">
            <p className="font-display text-[40px] leading-none font-semibold tracking-[-0.035em] tabular-nums">
              <CountUp value={d.krs.total_credits} />
              <span className="text-[18px] tracking-normal text-muted-foreground">
                {" "}
                / {d.krs.max_credits} SKS
              </span>
            </p>
            {d.krs.status === "rejected" && d.krs.review_note && (
              <p className="line-clamp-2 text-[13px] text-muted-foreground">“{d.krs.review_note}”</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge kind="krs" status={d.krs.status} />
              {d.period && <TileLink href="/mahasiswa/krs">{cta}</TileLink>}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="font-display text-xl font-semibold tracking-tight">Belum mengisi KRS</p>
            {d.period && (
              <p className="text-[13px] text-muted-foreground">
                {d.krsOpen
                  ? `Dibuka hingga ${formatDateTime(d.period.krs_close_at)} WIB.`
                  : `Masa KRS: ${formatDate(d.period.krs_open_at)} – ${formatDate(d.period.krs_close_at)}.`}
              </p>
            )}
            {d.period && <TileLink href="/mahasiswa/krs">{cta}</TileLink>}
          </div>
        )}
      </div>
    </BentoTile>
  );
}

/* ------------------------------------------------------------------ jadwal */

const phaseLabel = { done: "Selesai", ongoing: "Sedang berlangsung", upcoming: "Akan datang" } as const;
const phaseTone = { done: "success", ongoing: "highlight", upcoming: "neutral" } as const;

type ClassCardData = {
  id: string;
  class_name: string;
  start_time: string;
  end_time: string;
  room: string | null;
  courses: { code: string; name: string; credits: number } | null;
  lecturer: { full_name: string } | null;
};

function ClassRow({
  c,
  tone,
  pill,
  muted = false,
  children,
}: {
  c: ClassCardData;
  tone: ReturnType<ReturnType<typeof courseToneMap>>;
  pill: ReactNode;
  muted?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="flex gap-3.5">
      <div className="w-11 shrink-0 pt-3.5 tabular-nums">
        <p className="text-[14px] font-bold">{formatClock(c.start_time)}</p>
        <p className="text-[12px] text-subtle-foreground">{formatClock(c.end_time)}</p>
      </div>
      <div
        className={cn(
          "relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-border py-3.5 pr-4 pl-5",
          muted ? "bg-surface-muted" : "bg-card",
        )}
      >
        <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", tone.dot)} />
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-[15px] font-bold">{c.courses?.name}</p>
          {pill}
        </div>
        <p className="mt-1.5 text-[12px] text-muted-foreground">
          {c.courses?.code} · Kelas {c.class_name} · {c.courses?.credits} SKS
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px] text-muted-foreground">
          {c.room && (
            <span className="inline-flex items-center gap-1.5">
              <RiMapPin2Line size={13} aria-hidden className={tone.text} /> {c.room}
            </span>
          )}
          {c.lecturer && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <RiUser3Line size={13} aria-hidden className={tone.text} />
              <span className="truncate">{c.lecturer.full_name}</span>
            </span>
          )}
        </p>
        {children}
      </div>
    </li>
  );
}

function GroupLabel({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[12px]">
      <h3 className="font-sans font-bold tracking-[0.05em] uppercase">{title}</h3>
      <span className="text-muted-foreground">{hint}</span>
    </div>
  );
}

async function ScheduleTile({ profile }: { profile: CurrentProfile }) {
  const [d, codes] = await Promise.all([getTodayTile(profile), getEnrolledCourseCodes(profile.id)]);
  const toneOf = courseToneMap(codes);
  const todayInfo = d.week.find((w) => w.isToday);
  const nextWeekOnly = !todayInfo || (d.upcoming.length > 0 && d.upcoming.every((c) => c.nextWeek));

  return (
    <BentoTile
      spotlight={false}
      title="Jadwal Hari Ini"
      icon={RiCalendarEventLine}
      className="h-full"
      action={<Pill tone="neutral" label={`${d.classCount} kelas aktif`} />}
    >
      {d.classCount === 0 ? (
        <EmptyState
          size="compact"
          icon={RiCalendarEventLine}
          title="Belum ada jadwal kuliah"
          description="Jadwal muncul setelah KRS disetujui."
        />
      ) : (
        <div className="space-y-[18px]">
          <ol className="grid grid-cols-6 gap-1.5 sm:gap-2" aria-label="Pekan ini">
            {d.week.map((w) => (
              <li
                key={w.date}
                aria-current={w.isToday ? "date" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl py-2.5",
                  w.isToday ? "bg-inverse text-inverse-foreground" : "bg-background",
                )}
              >
                <span
                  className={cn(
                    "text-[11px] font-medium",
                    w.isToday ? "text-inverse-muted" : "text-muted-foreground",
                  )}
                >
                  {SHORT_DAY[w.day]}
                </span>
                <span className="text-[16px] font-bold tabular-nums">{w.dayNum}</span>
                <span className="flex h-1.5 items-center gap-[3px]">
                  {w.codes.map((code, i) => (
                    <span
                      key={`${code}-${i}`}
                      aria-hidden
                      className={cn(
                        "size-1.5 rounded-full",
                        w.isToday ? "bg-inverse-foreground" : toneOf(code).dot,
                      )}
                    />
                  ))}
                </span>
                <span className="sr-only">
                  {dayLabel[w.day]} {w.dayNum}:{" "}
                  {w.codes.length ? `${w.codes.length} kelas` : "tidak ada kelas"}
                </span>
              </li>
            ))}
          </ol>

          <section className="space-y-3" aria-label="Kelas hari ini">
            <GroupLabel
              title={
                todayInfo
                  ? `Hari ini · ${dayLabel[todayInfo.day]}, ${shortDate(todayInfo.date)}`
                  : "Hari ini · Minggu"
              }
              hint={`${d.today.length} kelas`}
            />
            {d.today.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border-strong px-4 py-5 text-center text-[13px] text-muted-foreground">
                Tidak ada kuliah hari ini. Manfaatkan waktu untuk mengerjakan tugas.
              </p>
            ) : (
              <ol className="space-y-3">
                {d.today.map((c) => (
                  <ClassRow
                    key={c.id}
                    c={c}
                    tone={toneOf(c.courses?.code)}
                    muted={c.phase === "done"}
                    pill={<Pill tone={phaseTone[c.phase]} label={phaseLabel[c.phase]} />}
                  >
                    {c.session && (
                      <div className="mt-3">
                        {c.session.checkedIn ? (
                          <StatusBadge kind="attendance" status="hadir" />
                        ) : (
                          <Button asChild size="sm">
                            <Link href="/mahasiswa/absensi/check-in">
                              <RiQrScan2Line aria-hidden />
                              Check-in sekarang
                            </Link>
                          </Button>
                        )}
                      </div>
                    )}
                  </ClassRow>
                ))}
              </ol>
            )}
          </section>

          {d.upcoming.length > 0 && (
            <section className="space-y-3" aria-label="Kelas berikutnya">
              <GroupLabel title="Berikutnya" hint={nextWeekOnly ? "Pekan depan" : "Pekan ini"} />
              <ol className="space-y-3">
                {d.upcoming.map((c) => {
                  const tone = toneOf(c.courses?.code);
                  return (
                    <ClassRow
                      key={c.id}
                      c={c}
                      tone={tone}
                      pill={
                        <span
                          className={cn(
                            "inline-flex h-[19px] items-center rounded-full px-2.5 text-[11px] font-bold whitespace-nowrap text-foreground",
                            tone.soft,
                          )}
                        >
                          {dayLabel[c.day]}, {shortDate(c.date)}
                        </span>
                      }
                    />
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      )}
    </BentoTile>
  );
}

/* ------------------------------------------------------------------ tenggat */

async function DeadlineTile({ profile }: { profile: CurrentProfile }) {
  const [{ items }, codes] = await Promise.all([
    getDeadlineTile(profile),
    getEnrolledCourseCodes(profile.id),
  ]);
  const toneOf = courseToneMap(codes);
  return (
    <BentoTile
      spotlight={false}
      title="Tenggat Terdekat"
      icon={RiTaskLine}
      className="h-full"
      action={<TileLink href="/mahasiswa/tugas">Semua tugas</TileLink>}
    >
      {items.length === 0 ? (
        <EmptyState
          size="compact"
          icon={RiTaskLine}
          title="Tidak ada tugas tertunda"
          description="Semua tugas yang berjalan sudah dikumpulkan."
        />
      ) : (
        <ul className="-my-3 divide-y divide-border">
          {items.map((a) => {
            const tone = toneOf(a.courseCode);
            return (
              <li key={a.id}>
                <Link
                  href={`/mahasiswa/tugas/${a.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                >
                  <span
                    className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tone.soft)}
                  >
                    <RiTaskLine size={18} aria-hidden className={tone.text} />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-[14px] font-semibold">{a.title}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {a.course} · {a.className}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Pill
                      tone={a.dueUrgent ? "highlight" : a.dueSoon ? "brand" : "neutral"}
                      label={a.dueLabel}
                      className="font-bold"
                    />
                    <time dateTime={a.dueAt} className="text-[12px] text-muted-foreground tabular-nums">
                      {formatDateTime(a.dueAt)}
                    </time>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </BentoTile>
  );
}

/* ------------------------------------------------------------------ kehadiran */

async function AttendanceTile({ profile }: { profile: CurrentProfile }) {
  const [d, codes] = await Promise.all([getAttendanceTile(profile), getEnrolledCourseCodes(profile.id)]);
  const toneOf = courseToneMap(codes);
  return (
    <BentoTile
      spotlight={false}
      title="Kehadiran"
      icon={RiUserFollowLine}
      action={<TileLink href="/mahasiswa/absensi">Rekap</TileLink>}
    >
      {d.average == null ? (
        <EmptyState
          size="compact"
          icon={RiUserFollowLine}
          title="Belum ada pertemuan"
          description={d.classCount ? "Rekap muncul setelah sesi absensi pertama ditutup." : undefined}
        />
      ) : (
        <InView className="space-y-3.5">
          <div className="flex items-end gap-2.5">
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
              <CountUp value={d.average} decimals={Number.isInteger(d.average) ? 0 : 1} duration={1.1} />
              <span className="text-[16px] text-muted-foreground">%</span>
            </p>
            <p className="text-[13px] text-muted-foreground">rata-rata {d.measuredCount} mata kuliah</p>
          </div>
          <ul className="flex gap-1" aria-label="Kehadiran per mata kuliah">
            {d.classes.map((c, i) => {
              const tone = toneOf(c.code);
              return (
                <li
                  key={c.classId}
                  title={`${c.name}: ${c.percent == null ? "belum ada sesi" : `${c.percent}%`}`}
                  className={cn("h-2 flex-1 overflow-hidden rounded-[4px]", tone.track)}
                >
                  <span
                    aria-hidden
                    className={cn("block h-full anim-grow-right rounded-[4px]", tone.dot)}
                    style={{ width: `${c.percent ?? 0}%`, "--i": i } as CSSProperties}
                  />
                  <span className="sr-only">
                    {c.name}: {c.percent == null ? "belum ada sesi" : `${c.percent}%`}
                  </span>
                </li>
              );
            })}
          </ul>
          {d.low.length > 0 ? (
            <div className="rounded-xl bg-danger-soft p-3 text-[13px] text-destructive" role="status">
              <p className="flex items-center gap-1.5 font-semibold">
                <RiErrorWarningLine size={16} aria-hidden />
                Di bawah {d.minPercent}%, berisiko tidak boleh ikut UAS
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {d.low.map((c) => (
                  <li key={c.classId} className="flex justify-between gap-3">
                    <span className="truncate">{c.label}</span>
                    <span className="font-semibold tabular-nums">{c.percent}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="rounded-xl bg-success-soft px-3 py-2 text-[13px] font-semibold text-success">
              Kehadiran {d.measuredCount} mata kuliah ≥ {d.minPercent}%, memenuhi syarat UAS
            </p>
          )}
        </InView>
      )}
    </BentoTile>
  );
}

/* ------------------------------------------------------------------ pengumuman */

async function AnnouncementTile() {
  const items = await getAnnouncementTile();
  const toneOf = courseToneMap(
    items.map((a) => a.course_classes?.courses?.code).filter((c): c is string => Boolean(c)),
  );
  return (
    <BentoTile
      spotlight={false}
      title="Pengumuman Terbaru"
      icon={RiMegaphoneLine}
      className="h-full"
      action={<TileLink href="/pengumuman">Semua</TileLink>}
    >
      {items.length === 0 ? (
        <EmptyState size="compact" icon={RiMegaphoneLine} title="Belum ada pengumuman" />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((a) => {
            const course = a.course_classes;
            const tone = course ? toneOf(course.courses?.code) : null;
            return (
              <li key={a.id} className="space-y-[7px] py-3.5 first:pt-1 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-1.5 text-[15px] font-semibold">
                    {a.is_pinned && (
                      <RiPushpin2Fill size={14} aria-label="Disematkan" className="shrink-0 text-gold" />
                    )}
                    <span className="line-clamp-1">{a.title}</span>
                  </p>
                  <time
                    dateTime={a.published_at}
                    className="shrink-0 pt-0.5 text-[12px] text-muted-foreground"
                  >
                    {formatDate(a.published_at)}
                  </time>
                </div>
                <p className="line-clamp-2 text-[13px] leading-normal text-muted-foreground">
                  {markdownToPlain(a.body)}
                </p>
                <span
                  className={cn(
                    "inline-flex h-[19px] items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold text-foreground",
                    tone ? tone.soft : "bg-muted",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("size-1.5 rounded-full", tone ? tone.dot : "bg-foreground")}
                  />
                  {course ? `${course.courses?.name} · ${course.class_name}` : "Kampus"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </BentoTile>
  );
}

/* ------------------------------------------------------------------ tren IPS */

async function TrendTile({ profile }: { profile: CurrentProfile }) {
  const d = await getGpaTile(profile);
  const list = d.semesters;
  const minIps = Math.min(...list.map((s) => s.ips ?? 0), 4);
  // Sumbu dimulai di 3,00 (desain) atau lebih rendah bila ada IPS di bawahnya — batang tetap jujur.
  const floor = Math.max(0, Math.min(3, Math.floor(minIps * 2) / 2 - 0.5));
  const ticks = [4, (4 + floor) / 2, floor];
  const totalCredits = list.reduce((s, x) => s + (x.credits ?? 0), 0);

  return (
    <BentoTile
      spotlight={false}
      title="Tren IPS"
      icon={RiBarChartBoxLine}
      className="h-full"
      action={<TileLink href="/mahasiswa/khs">KHS</TileLink>}
    >
      {list.length === 0 ? (
        <EmptyState size="compact" icon={RiBarChartBoxLine} title="Belum ada nilai final" />
      ) : (
        <InView className="flex flex-1 flex-col gap-5">
          <figure aria-label="Indeks prestasi semester">
            <div className="relative h-[260px] pl-8">
              {ticks.map((t, i) => (
                <div
                  key={t}
                  aria-hidden
                  className="absolute inset-x-0 flex items-center gap-2"
                  style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
                >
                  <span className="w-6 -translate-y-1/2 text-right text-[11px] text-subtle-foreground tabular-nums">
                    {formatGpa(t)}
                  </span>
                  <span
                    className={cn(
                      "h-px flex-1 -translate-y-1/2",
                      i === ticks.length - 1 ? "bg-border-strong" : "bg-border",
                    )}
                  />
                </div>
              ))}
              <ul className="absolute inset-y-0 right-0 left-8 flex items-end justify-around gap-3">
                {list.map((s, i) => {
                  const isLast = i === list.length - 1;
                  const h = (((s.ips ?? floor) - floor) / (4 - floor)) * 100;
                  return (
                    <li
                      key={s.period_code}
                      style={{ "--i": i, "--d": `${i * 110 + 520}ms` } as CSSProperties}
                      className="group flex h-full w-full max-w-[52px] flex-col items-center justify-end gap-1.5"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "anim-rise text-[13px] font-bold tabular-nums transition-transform duration-300 ease-out-expo group-hover:-translate-y-1",
                          isLast && "text-brand",
                        )}
                      >
                        {s.ips == null ? (
                          formatGpa(null)
                        ) : (
                          <CountUp value={s.ips} decimals={2} duration={1.2} />
                        )}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "w-full origin-bottom anim-grow-up rounded-t-lg rounded-b-[4px] transition-[filter,transform] duration-300 ease-out-expo group-hover:scale-x-[1.06] group-hover:brightness-95",
                          isLast ? "bg-gold" : "bg-gold-100 dark:bg-gold/30",
                        )}
                        style={{ height: `${Math.max(h, 2)}%` }}
                      />
                      <span className="sr-only">
                        {s.period_name}: IPS {formatGpa(s.ips)}, {s.credits} SKS
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <ul aria-hidden className="mt-2 flex justify-around gap-3 pl-8">
              {list.map((s, i) => (
                <li
                  key={s.period_code}
                  className={cn(
                    "w-full max-w-[52px] text-center text-[11px]",
                    i === list.length - 1 ? "font-bold text-foreground" : "font-medium text-muted-foreground",
                  )}
                >
                  Smt {i + 1}
                </li>
              ))}
            </ul>
          </figure>

          <table className="w-full text-[13px]">
            <caption className="sr-only">IPS per semester</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Semester</th>
                <th scope="col">SKS</th>
                <th scope="col">IPS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s, i) => {
                const isLast = i === list.length - 1;
                return (
                  <tr
                    key={s.period_code}
                    style={{ "--i": i, "--d": "700ms" } as CSSProperties}
                    className="anim-rise border-b border-border"
                  >
                    <th
                      scope="row"
                      className={cn("py-[11px] text-left", isLast ? "font-semibold" : "font-medium")}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className={cn(
                            "size-2.5 shrink-0 rounded-[4px]",
                            isLast ? "bg-gold" : "bg-gold-100 dark:bg-gold/30",
                          )}
                        />
                        Smt {i + 1} · {s.period_name}
                      </span>
                    </th>
                    <td className="w-14 py-[11px] text-right text-[12px] text-muted-foreground tabular-nums">
                      {s.credits} SKS
                    </td>
                    <td
                      className={cn(
                        "w-12 py-[11px] text-right font-bold tabular-nums",
                        isLast && "text-brand",
                      )}
                    >
                      {formatGpa(s.ips)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div
            style={{ "--d": `${list.length * 80 + 760}ms` } as CSSProperties}
            className="mt-auto flex anim-rise items-center justify-between rounded-xl bg-success-soft px-4 py-3.5 text-success"
          >
            <span className="text-[13px]">IPK kumulatif · {d.credits.passed || totalCredits} SKS</span>
            <span className="font-display text-[20px] font-semibold tabular-nums">
              {d.ipk == null ? formatGpa(null) : <CountUp value={d.ipk} decimals={2} duration={1.2} />}
            </span>
          </div>
        </InView>
      )}
    </BentoTile>
  );
}

import { RiArrowLeftSLine, RiArrowRightSLine, RiCalendarEventLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { type BadgeTone, Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";

import {
  type AgendaItem,
  categoryLabel,
  type GridDay,
  itemsOnDay,
  MONTH_NAMES,
  monthKey,
  shiftMonth,
  WEEKDAYS_SHORT,
  type YearMonth,
} from "../rules";
import { DeleteEventButton } from "./event-manager";

const chipClass: Record<string, string> = {
  akademik: "bg-brand-soft text-brand",
  ujian: "bg-warning-soft text-warning",
  libur: "bg-danger-soft text-destructive",
  tugas: "bg-info-soft text-info",
  kuis: "bg-success-soft text-success",
  perwalian: "bg-navy-soft text-navy",
};

const dotClass: Record<string, string> = {
  akademik: "bg-brand",
  ujian: "bg-warning",
  libur: "bg-destructive",
  tugas: "bg-info",
  kuis: "bg-success",
  perwalian: "bg-navy",
};

const toneOf = (i: AgendaItem): BadgeTone =>
  i.kind === "tugas"
    ? "info"
    : i.kind === "kuis"
      ? "success"
      : i.kind === "perwalian"
        ? "navy"
        : i.category === "ujian"
          ? "warning"
          : i.category === "libur"
            ? "danger"
            : "brand";

const labelOf = (i: AgendaItem) =>
  i.kind === "tugas"
    ? "Tenggat tugas"
    : i.kind === "kuis"
      ? "Kuis ditutup"
      : i.kind === "perwalian"
        ? "Perwalian"
        : categoryLabel[i.category ?? "akademik"];

const keyOf = (i: AgendaItem) => (i.kind === "event" ? (i.category ?? "akademik") : i.kind);

const fmtDay = (date: string) =>
  new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

const legend = [
  { key: "akademik", label: "Akademik" },
  { key: "ujian", label: "Ujian" },
  { key: "libur", label: "Libur" },
  { key: "tugas", label: "Tenggat tugas" },
  { key: "kuis", label: "Kuis" },
  { key: "perwalian", label: "Perwalian" },
];

function DayCell({ d, items, today }: { d: GridDay; items: AgendaItem[]; today: string }) {
  const isToday = d.date === today;
  return (
    <div
      className={cn(
        "min-h-16 space-y-1 border-t border-l border-border p-1.5 md:min-h-24",
        !d.inMonth && "bg-surface-muted/60 text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "inline-flex size-6 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums",
          isToday && "bg-primary text-primary-foreground",
        )}
        aria-current={isToday ? "date" : undefined}
      >
        {d.day}
      </span>
      <ul className="hidden space-y-0.5 md:block">
        {items.slice(0, 3).map((i) => (
          <li
            key={`${i.kind}-${i.id}`}
            className={cn("truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium", chipClass[keyOf(i)])}
          >
            {i.title}
          </li>
        ))}
        {items.length > 3 && (
          <li className="px-1.5 text-[11px] text-muted-foreground">+{items.length - 3} lagi</li>
        )}
      </ul>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-0.5 md:hidden" aria-hidden>
          {items.slice(0, 4).map((i) => (
            <span key={`${i.kind}-${i.id}`} className={cn("size-1.5 rounded-full", dotClass[keyOf(i)])} />
          ))}
        </div>
      )}
      {items.length > 0 && <span className="sr-only">{items.map((i) => i.title).join(", ")}</span>}
    </div>
  );
}

/** Kalender bulan + agenda. Navigasi bulan lewat ?bulan=YYYY-MM. */
export function CalendarView({
  ym,
  weeks,
  items,
  today,
  canManage,
}: {
  ym: YearMonth;
  weeks: GridDay[][];
  items: AgendaItem[];
  today: string;
  canManage: boolean;
}) {
  const prefix = monthKey(ym);
  const agenda = items
    .filter((i) => i.endsOn.slice(0, 7) >= prefix && i.startsOn.slice(0, 7) <= prefix)
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.kind.localeCompare(b.kind));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
      <section
        aria-labelledby="bulan"
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 id="bulan" className="font-display text-2xl font-semibold">
            {MONTH_NAMES[ym.month - 1]} {ym.year}
          </h2>
          <div className="flex items-center gap-1">
            <Button asChild variant="outline" size="icon" aria-label="Bulan sebelumnya">
              <Link href={`?bulan=${monthKey(shiftMonth(ym, -1))}`} scroll={false}>
                <RiArrowLeftSLine aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/kalender" scroll={false}>
                Hari ini
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon" aria-label="Bulan berikutnya">
              <Link href={`?bulan=${monthKey(shiftMonth(ym, 1))}`} scroll={false}>
                <RiArrowRightSLine aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-r border-b border-border" role="presentation">
          {WEEKDAYS_SHORT.map((w) => (
            <div
              key={w}
              className="border-l border-border px-1.5 pb-2 text-[12px] font-semibold text-muted-foreground"
            >
              {w}
            </div>
          ))}
          {weeks.flat().map((d) => (
            <DayCell key={d.date} d={d} items={itemsOnDay(items, d.date)} today={today} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 p-5 text-[12px] text-muted-foreground">
          {legend.map((l) => (
            <li key={l.key} className="inline-flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm", dotClass[l.key])} aria-hidden />
              {l.label}
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="agenda"
        className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-card"
      >
        <h2 id="agenda" className="text-[17px] font-semibold">
          Agenda bulan ini
        </h2>
        {agenda.length === 0 ? (
          <EmptyState size="compact" icon={RiCalendarEventLine} title="Tidak ada agenda" />
        ) : (
          <ol className="space-y-2">
            {agenda.map((i) => {
              const body = (
                <>
                  <div className="w-16 shrink-0 text-[12px] font-semibold text-muted-foreground">
                    {fmtDay(i.startsOn)}
                    {i.endsOn !== i.startsOn && (
                      <span className="block font-normal">s.d. {fmtDay(i.endsOn)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[14px] font-medium">{i.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Pill tone={toneOf(i)} label={labelOf(i)} />
                      {i.meta && i.kind !== "event" && (
                        <span className="text-[12px] text-muted-foreground">{i.meta}</span>
                      )}
                    </div>
                    {i.meta && i.kind === "event" && (
                      <p className="text-[12px] text-muted-foreground">{i.meta}</p>
                    )}
                  </div>
                </>
              );
              return (
                <li key={`${i.kind}-${i.id}`} className="flex items-start gap-2">
                  {i.href ? (
                    <Link
                      href={i.href}
                      className="flex flex-1 items-start gap-3 rounded-2xl p-2 outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex flex-1 items-start gap-3 p-2">{body}</div>
                  )}
                  {canManage && i.kind === "event" && <DeleteEventButton id={i.id} title={i.title} />}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

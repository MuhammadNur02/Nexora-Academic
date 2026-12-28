import { RiErrorWarningFill } from "@remixicon/react";
import { cn } from "cn";

import type { CourseTone } from "@/lib/course-colors";
import { formatClock } from "@/lib/format";
import { DAYS, dayLabel, type DayOfWeek } from "@/lib/schedule";

export type TimelineItem = {
  id: string;
  title: string;
  subtitle?: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  /** Sorot merah (bentrok). */
  conflict?: boolean;
  /** Warna identitas mata kuliah (courseToneMap). */
  tone?: CourseTone;
};

const toMinutes = (t: string) => {
  const [h = "0", m = "0"] = t.split(":");
  return Number(h) * 60 + Number(m);
};

/**
 * Jadwal mingguan Senin–Sabtu. Desktop: grid waktu; mobile: daftar per hari.
 * Item bentrok diberi warna danger + ikon (tidak hanya warna — a11y).
 */
export function ScheduleTimeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  if (items.length === 0) return null;
  const start = Math.min(7 * 60, ...items.map((i) => toMinutes(i.startTime)));
  const end = Math.max(17 * 60, ...items.map((i) => toMinutes(i.endTime)));
  const startHour = Math.floor(start / 60);
  const endHour = Math.ceil(end / 60);
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const PX_PER_MIN = 0.9;
  const height = (endHour - startHour) * 60 * PX_PER_MIN;

  return (
    <div className={className}>
      {/* Desktop grid */}
      <div className="hidden md:block">
        <div className="grid grid-cols-[3rem_repeat(6,minmax(0,1fr))] gap-x-2">
          <div />
          {DAYS.map((d) => (
            <div key={d} className="pb-2 text-center text-[12px] font-semibold text-muted-foreground">
              {dayLabel[d]}
            </div>
          ))}
          <div className="relative" style={{ height }}>
            {hours.map((h) => (
              <span
                key={h}
                className="absolute right-1 -translate-y-1/2 text-[11px] text-subtle-foreground tabular"
                style={{ top: (h - startHour) * 60 * PX_PER_MIN }}
              >
                {String(h).padStart(2, "0")}.00
              </span>
            ))}
          </div>
          {DAYS.map((d) => (
            <div
              key={d}
              className="relative rounded-xl border border-border bg-surface-muted/45"
              style={{ height }}
            >
              {hours.slice(1, -1).map((h) => (
                <span
                  key={h}
                  aria-hidden
                  className="absolute inset-x-0 border-t border-border"
                  style={{ top: (h - startHour) * 60 * PX_PER_MIN }}
                />
              ))}
              {items
                .filter((i) => i.day === d)
                .map((i) => (
                  <div
                    key={i.id}
                    className={cn(
                      "absolute inset-x-[3px] space-y-0.5 overflow-hidden rounded-lg border bg-surface py-[7px] pr-1.5 pl-2 text-[11px] leading-tight",
                      i.conflict
                        ? "z-10 border-destructive/40 bg-danger-soft text-destructive"
                        : i.tone
                          ? i.tone.border
                          : "border-primary/20",
                    )}
                    style={{
                      top: (toMinutes(i.startTime) - startHour * 60) * PX_PER_MIN,
                      height: Math.max((toMinutes(i.endTime) - toMinutes(i.startTime)) * PX_PER_MIN, 28),
                    }}
                    title={`${i.title} · ${formatClock(i.startTime)}–${formatClock(i.endTime)}`}
                  >
                    {!i.conflict && i.tone && (
                      <span aria-hidden className={cn("absolute inset-0", i.tone.soft)} />
                    )}
                    <p className="relative flex items-center gap-1 font-bold">
                      {i.conflict && (
                        <RiErrorWarningFill size={12} aria-label="Bentrok" className="shrink-0" />
                      )}
                      <span className="line-clamp-2">{i.title}</span>
                    </p>
                    <p className="relative truncate font-semibold text-muted-foreground tabular">
                      {formatClock(i.startTime)}–{formatClock(i.endTime)}
                    </p>
                    {i.subtitle && <p className="relative truncate text-muted-foreground">{i.subtitle}</p>}
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile list */}
      <ul className="space-y-4 md:hidden">
        {DAYS.filter((d) => items.some((i) => i.day === d)).map((d) => (
          <li key={d}>
            <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">{dayLabel[d]}</p>
            <ul className="space-y-1.5">
              {items
                .filter((i) => i.day === d)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((i) => (
                  <li
                    key={i.id}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px]",
                      i.conflict ? "bg-danger-soft text-destructive" : "bg-surface-muted",
                    )}
                  >
                    {!i.conflict && i.tone && (
                      <span aria-hidden className={cn("h-7 w-1 shrink-0 rounded-full", i.tone.dot)} />
                    )}
                    <span className="w-24 shrink-0 font-semibold tabular">
                      {formatClock(i.startTime)}–{formatClock(i.endTime)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{i.title}</span>
                    {i.conflict && <RiErrorWarningFill size={14} aria-label="Bentrok" className="shrink-0" />}
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

"use client";

import { RiTimerLine } from "@remixicon/react";
import { cn } from "cn";
import { useEffect, useState } from "react";

import { formatDateTime } from "@/lib/format";

type CountdownTimerProps = {
  /** ISO timestamp tenggat */
  dueAt: string;
  /** Waktu server saat render — menghindari hydration mismatch & dipakai sebelum jam client berjalan */
  initialNowMs: number;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86_400),
    h: Math.floor((s % 86_400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

/** Hitung mundur tenggat (T3.5.4). Merah < 24 jam, "Lewat tenggat" setelah lewat. */
export function CountdownTimer({ dueAt, initialNowMs, className }: CountdownTimerProps) {
  const dueMs = Date.parse(dueAt);
  const [now, setNow] = useState(initialNowMs);

  useEffect(() => {
    // Sinkron ke jam client segera, lalu tiap detik selama belum lewat
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const left = dueMs - now;
  const passed = left <= 0;
  const urgent = !passed && left < 86_400_000;
  const { d, h, m, s } = parts(left);

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl px-4 py-3",
        passed
          ? "bg-muted text-muted-foreground"
          : urgent
            ? "bg-danger-soft text-destructive"
            : "bg-brand-soft text-brand",
        className,
      )}
    >
      <RiTimerLine size={22} aria-hidden className="shrink-0" />
      <div className="min-w-0">
        <p className="text-[12px] font-medium opacity-80">{passed ? "Tenggat" : "Sisa waktu"}</p>
        {passed ? (
          <p className="font-semibold">Lewat tenggat · {formatDateTime(dueAt)}</p>
        ) : (
          // role="timer" tanpa aria-live: pembaca layar tidak dibanjiri tiap detik
          <p
            role="timer"
            aria-label={`Sisa waktu ${d} hari ${h} jam ${m} menit`}
            className="font-mono text-lg font-semibold tabular-nums"
          >
            {d > 0 && <span>{d} hari </span>}
            {pad(h)}:{pad(m)}:{pad(s)}
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { cn } from "cn";
import { useInView, useReducedMotion } from "motion/react";
import { type ReactNode, useRef } from "react";

type ProgressRingProps = {
  /** 0–1 */
  value: number;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
  className?: string;
  /** Kelas warna isian (default `stroke-primary`). */
  indicatorClassName?: string;
};

/**
 * Ring progress SVG (role=progressbar). Track = border, isian = primary; ujung membulat.
 * Isian berputar dari 0 ke nilainya saat ring pertama kali terlihat (dimuat / di-scroll).
 */
export function ProgressRing({
  value,
  size = 132,
  stroke = 12,
  label,
  children,
  className,
  indicatorClassName = "stroke-primary",
}: ProgressRingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion() ?? false;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(value, 0), 1);
  const shown = inView || reduce ? clamped : 0;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
          className={cn(
            indicatorClassName,
            "transition-[stroke-dashoffset] duration-[1100ms] ease-out-expo",
            shown === 0 && "opacity-0",
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

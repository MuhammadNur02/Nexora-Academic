"use client";

import { cn } from "cn";
import { useReducedMotion } from "motion/react";
import { useRef, useState, type ComponentProps, type PointerEvent } from "react";

type SpotlightCardProps = ComponentProps<"div"> & {
  /** Warna sorotan; default token `--spotlight` (oranye lembut, menyesuaikan tema). */
  spotlightColor?: string;
  /** Diameter sorotan dalam px. */
  radius?: number;
};

/**
 * Spotlight Card (terinspirasi React Bits): sorotan radial mengikuti kursor.
 * Nonaktif pada perangkat sentuh dan saat prefers-reduced-motion.
 */
export function SpotlightCard({
  className,
  spotlightColor = "var(--spotlight)",
  radius = 420,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(e);
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  function handleLeave(e: PointerEvent<HTMLDivElement>) {
    onPointerLeave?.(e);
    setPos(null);
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        "group/spotlight relative isolate overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-card",
        "transition-[box-shadow,transform,border-color] duration-300 ease-apple hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
      {...props}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-300"
        style={{
          opacity: pos ? 1 : 0,
          background: pos
            ? `radial-gradient(${radius}px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 70%)`
            : undefined,
        }}
      />
      {children}
    </div>
  );
}

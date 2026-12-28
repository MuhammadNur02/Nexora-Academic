"use client";

import { cn } from "cn";
import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";

import { ease } from "@/lib/motion";

type CountUpProps = {
  value: number;
  /** Jumlah desimal (IPK = 2). */
  decimals?: number;
  duration?: number;
  className?: string;
  suffix?: string;
};

/** Count Up (terinspirasi React Bits): angka beranimasi saat masuk viewport, format id-ID. */
export function CountUp({ value, decimals = 0, duration = 0.8, className, suffix = "" }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion() ?? false;
  const fmt = useMemo(
    () =>
      new Intl.NumberFormat("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    [decimals],
  );
  const final = `${fmt.format(value)}${suffix}`;

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView || reduce) return;
    const controls = animate(0, value, {
      duration,
      ease: ease.outExpo,
      onUpdate: (v) => {
        node.textContent = `${fmt.format(v)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, reduce, value, duration, fmt, suffix]);

  // Render nilai akhir di server (SEO/no-JS), animasi menimpa teks saat terlihat.
  return (
    <span ref={ref} className={cn("tabular", className)} aria-label={final}>
      {final}
    </span>
  );
}

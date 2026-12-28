"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef } from "react";

/**
 * Pemicu animasi masuk berbasis CSS. Server merender `data-inview="pending"` (animasi `anim-*`
 * di dalamnya tertahan di keadaan awal); saat blok ≥15% terlihat — langsung ketika halaman
 * dimuat bila sudah di layar, atau saat di-scroll — atribut diganti `"true"` dan animasi
 * berjalan sekali. Atribut diubah langsung di DOM (bukan state) agar tidak memicu render ulang.
 */
export function InView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => {
      el.dataset.inview = "true";
    };
    if (typeof IntersectionObserver === "undefined") return show();
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} data-inview="pending" className={cn(className)}>
      {children}
    </div>
  );
}

"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";

import { buttonVariants } from "@/components/ui/button";
import { spring } from "@/lib/motion";

const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  angle: (i / 18) * Math.PI * 2 + (i % 3) * 0.2,
  dist: 90 + (i % 4) * 22,
  tone: i % 2 ? "bg-primary" : "bg-gold",
  rot: (i % 2 ? 1 : -1) * (120 + i * 15),
  w: i % 3 === 0 ? "w-1.5 h-3" : "size-2",
}));

/**
 * Check-in berhasil: centang digambar (stroke 400ms), halo berdenyut sekali, konfeti oranye 1,2 dtk,
 * getar singkat bila didukung. Reduced motion → hanya fade.
 */
export function CheckInSuccess({ meeting }: { meeting: number | null }) {
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    if (!reduce && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(30);
  }, [reduce]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduce ? { duration: 0.15 } : spring.bouncy}
      className="flex flex-col items-center gap-5 py-6 text-center"
      role="status"
    >
      <div className="relative flex size-36 items-center justify-center">
        {!reduce && (
          <>
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-success/25"
              initial={{ scale: 0.6, opacity: 0.8 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut", delay: 0.25 }}
            />
            {CONFETTI.map((c, i) => (
              <motion.span
                key={i}
                aria-hidden
                className={`absolute rounded-[2px] ${c.tone} ${c.w}`}
                initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: Math.cos(c.angle) * c.dist,
                  y: Math.sin(c.angle) * c.dist + 40,
                  opacity: 0,
                  rotate: c.rot,
                }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
              />
            ))}
          </>
        )}
        <svg viewBox="0 0 120 120" className="relative size-32" aria-hidden>
          <circle cx="60" cy="60" r="56" className="fill-success" />
          <motion.path
            d="M36 62 L53 78 L86 44"
            fill="none"
            stroke="white"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduce ? 0 : 0.4, ease: "easeOut", delay: 0.15 }}
          />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-display text-[28px] font-medium">Kehadiran tercatat</p>
        {meeting && <p className="text-muted-foreground">Pertemuan ke-{meeting}</p>}
      </div>
      <div className="w-full max-w-xs space-y-2">
        <div className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
          <motion.div
            className="h-full rounded-full bg-success"
            initial={{ width: reduce ? "100%" : "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: reduce ? 0 : 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
          />
        </div>
        <p className="text-[12px] text-muted-foreground">Status: hadir</p>
      </div>
      <Link href="/mahasiswa/absensi" className={buttonVariants({ variant: "outline" })}>
        Lihat rekap kehadiran
      </Link>
    </motion.div>
  );
}

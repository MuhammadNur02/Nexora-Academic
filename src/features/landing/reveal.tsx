"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { ease } from "@/lib/motion";

/**
 * Muncul saat masuk viewport: fade-up + scale 0,98→1 (sekali). Reduced motion → fade saja.
 * `fadeOnly`: tanpa transform — wajib untuk kartu berisi elemen `fixed` (WallpaperWindow),
 * karena transform pada leluhur membuat elemen fixed ikut bergeser bersama kartu.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  fadeOnly = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  fadeOnly?: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      className={className}
      initial={reduce || fadeOnly ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
      whileInView={reduce || fadeOnly ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: reduce ? 0.15 : 0.6, ease: ease.outExpo, delay: reduce ? 0 : delay }}
    >
      {children}
    </motion.div>
  );
}

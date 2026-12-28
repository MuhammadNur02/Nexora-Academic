"use client";

import { motion, useReducedMotion } from "motion/react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";

const PERIOD = 10;
const R = 44;
const CIRC = 2 * Math.PI * R;

/**
 * Ilustrasi tile "Absensi QR dinamis" di landing (dekoratif, bukan kode sesi nyata): kartu QR
 * dengan garis pindai, cincin hitung mundur 10 detik, dan chip kode sesi contoh.
 */
export function QrVisual() {
  const reduce = useReducedMotion();
  const [left, setLeft] = useState(8);

  const modules = useMemo(() => {
    const qr = QRCode.create("NEXORA-ACADEMIC-CONTOH", { errorCorrectionLevel: "L" });
    const { size, data } = qr.modules;
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (data[y * size + x]) cells.push({ x, y });
    return { size, cells };
  }, []);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setLeft((s) => (s <= 1 ? PERIOD : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <div aria-hidden className="flex items-center justify-between gap-4">
      <div className="relative size-[152px] shrink-0 overflow-hidden rounded-3xl bg-white p-[13px] shadow-[0_14px_34px_rgba(255,122,26,0.28)]">
        <svg
          viewBox={`0 0 ${modules.size} ${modules.size}`}
          className="size-full"
          shapeRendering="crispEdges"
        >
          {modules.cells.map((c) => (
            <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1} height={1} className="fill-ink" />
          ))}
        </svg>
        <motion.span
          className="absolute inset-x-2 h-[3px] rounded-full bg-gold shadow-[0_0_10px_rgba(255,122,26,0.8)]"
          initial={{ top: "12%" }}
          animate={reduce ? { top: "50%" } : { top: ["12%", "86%", "12%"] }}
          transition={reduce ? { duration: 0 } : { duration: 3.2, ease: "easeInOut", repeat: Infinity }}
        />
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="relative size-24">
          <svg viewBox="0 0 96 96" className="size-full -rotate-90">
            <circle cx="48" cy="48" r={R} strokeWidth="6" className="fill-none stroke-white/8" />
            <circle
              cx="48"
              cy="48"
              r={R}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - left / PERIOD)}
              className="fill-none stroke-gold drop-shadow-[0_0_6px_rgba(255,122,26,0.5)] transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[28px] leading-none font-bold tracking-[-0.02em] text-white tabular-nums">
              {String(left).padStart(2, "0")}
            </span>
            <span className="mt-1 text-[11px] font-medium text-white/55">detik lagi</span>
          </div>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-white/12 bg-white/6 px-3 py-2">
          <span className="text-[11px] font-semibold tracking-[0.1em] text-white/40 uppercase">
            Kode sesi
          </span>
          <span className="font-mono text-[14px] font-semibold text-gold-300">K7P·2QX</span>
        </div>
      </div>
    </div>
  );
}

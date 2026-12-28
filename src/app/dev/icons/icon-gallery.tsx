"use client";

import {
  RiArrowRightLine,
  RiBellFill,
  RiBellLine,
  RiDashboardFill,
  RiDashboardLine,
  RiDownload2Line,
  RiMegaphoneLine,
  RiRefreshLine,
  RiSettings3Line,
  RiUpload2Line,
  type RemixiconComponentType,
} from "@remixicon/react";
import { useReducedMotion } from "motion/react";
import { useState } from "react";

import { AnimatedRemixIcon, type IconAnimation } from "@/components/icons/animated-remix-icon";

const SAMPLES: {
  animation: IconAnimation;
  icon: RemixiconComponentType;
  activeIcon?: RemixiconComponentType;
  use: string;
}[] = [
  { animation: "scale", icon: RiDashboardLine, use: "Default (hover scale)" },
  { animation: "rotate", icon: RiSettings3Line, use: "Pengaturan" },
  { animation: "rotate", icon: RiRefreshLine, use: "Refresh / Role switcher" },
  { animation: "wiggle", icon: RiBellLine, use: "Notifikasi" },
  { animation: "wiggle", icon: RiMegaphoneLine, use: "Pengumuman" },
  { animation: "bounce", icon: RiUpload2Line, use: "Unggah" },
  { animation: "bounce", icon: RiDownload2Line, use: "Unduh" },
  { animation: "nudge", icon: RiArrowRightLine, use: "Lihat semua / panah" },
  { animation: "morph", icon: RiDashboardLine, activeIcon: RiDashboardFill, use: "Nav (Line → Fill)" },
  { animation: "morph", icon: RiBellLine, activeIcon: RiBellFill, use: "Toggle" },
  { animation: "none", icon: RiDashboardLine, use: "Tanpa animasi" },
];

export function IconGallery() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-[13px]">
        <span className="rounded-full bg-surface-muted px-3 py-1">
          prefers-reduced-motion: <strong>{reduce ? "reduce" : "no-preference"}</strong>
        </span>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Paksa state aktif
        </label>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {SAMPLES.map((s) => (
          <li key={`${s.animation}-${s.use}`}>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <AnimatedRemixIcon
                icon={s.icon}
                activeIcon={s.activeIcon}
                animation={s.animation}
                active={active}
                size={24}
              />
              <span className="min-w-0">
                <span className="block font-mono text-[12px] text-muted-foreground">{s.animation}</span>
                <span className="block text-[14px]">{s.use}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

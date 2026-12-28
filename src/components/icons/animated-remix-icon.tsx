"use client";

import { type RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from "motion/react";
import { useState } from "react";

import { spring } from "@/lib/motion";

export type IconAnimation =
  | "scale" // hover spring scale 1.12 (default)
  | "rotate" // rotasi halus (pengaturan, refresh, role switcher)
  | "wiggle" // goyang (notifikasi, pengumuman)
  | "bounce" // lompat kecil (upload, download)
  | "nudge" // geser kanan (panah, "lihat semua", logout)
  | "morph" // crossfade Line → Fill (nav aktif, toggle)
  | "none";

export type AnimatedRemixIconProps = {
  icon: RemixiconComponentType;
  /** Varian Fill untuk animasi "morph" dan state aktif. */
  activeIcon?: RemixiconComponentType;
  animation?: IconAnimation;
  /** Paksa state aktif (mis. item navigasi aktif) → ikon Fill + warna brand. */
  active?: boolean;
  /**
   * Animasi dipicu oleh parent `motion.*` yang memiliki `whileHover="hover"`
   * (propagasi variant), bukan oleh hover ikon itu sendiri.
   */
  triggerOnGroupHover?: boolean;
  size?: number;
  className?: string;
  /** Wajib bila ikon berdiri sendiri tanpa teks (ikon-only). */
  label?: string;
};

const hoverMap: Record<Exclude<IconAnimation, "morph" | "none">, TargetAndTransition> = {
  scale: { scale: 1.12, transition: spring.snappy },
  rotate: { rotate: 90, transition: spring.smooth },
  wiggle: { rotate: [0, -14, 12, -8, 6, 0], transition: { duration: 0.5 } },
  bounce: { y: [0, -4, 0], transition: { duration: 0.45, ease: "easeOut" } },
  nudge: { x: 3, transition: spring.snappy },
};

export function AnimatedRemixIcon({
  icon: Icon,
  activeIcon: ActiveIcon,
  animation = "scale",
  active = false,
  triggerOnGroupHover = false,
  size = 20,
  className,
  label,
}: AnimatedRemixIconProps) {
  const reduce = useReducedMotion() ?? false;
  const [hovered, setHovered] = useState(false);

  const showActive = Boolean(ActiveIcon) && (active || (animation === "morph" && hovered));
  const Current = showActive && ActiveIcon ? ActiveIcon : Icon;
  const hoverAnim =
    !reduce && animation !== "morph" && animation !== "none" ? hoverMap[animation] : undefined;

  return (
    <motion.span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-active={active || undefined}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center transition-colors duration-200",
        active ? "text-brand" : "text-current",
        triggerOnGroupHover && "group-hover:text-brand",
        className,
      )}
      style={{ width: size, height: size }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={triggerOnGroupHover ? undefined : hoverAnim}
      whileTap={reduce ? undefined : { scale: 0.88, transition: spring.snappy }}
      // Motion membuat elemen ber-gesture tap fokusable; ikon dekoratif tak boleh masuk urutan Tab
      tabIndex={-1}
      variants={triggerOnGroupHover && hoverAnim ? { hover: hoverAnim } : undefined}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={showActive ? "active" : "idle"}
          className="absolute inset-0 inline-flex items-center justify-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
          transition={spring.snappy}
        >
          <Current size={size} />
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

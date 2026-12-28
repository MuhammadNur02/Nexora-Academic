import type { TargetAndTransition, Transition, Variants } from "motion/react";

/** Preset spring — satu-satunya sumber nilai animasi (Skill.md §5). */
export const spring = {
  /** ikon, tombol, toggle */
  snappy: { type: "spring", stiffness: 500, damping: 30, mass: 0.6 },
  /** kartu, panel, layout */
  smooth: { type: "spring", stiffness: 260, damping: 28 },
  /** halaman, hero */
  gentle: { type: "spring", stiffness: 140, damping: 22 },
  /** sukses (check-in ✓) */
  bouncy: { type: "spring", stiffness: 420, damping: 14 },
} as const satisfies Record<string, Transition>;

export const duration = { fast: 0.15, base: 0.25, slow: 0.4, page: 0.5 } as const;

export const ease = {
  apple: [0.25, 0.1, 0.25, 1],
  outExpo: [0.16, 1, 0.3, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: duration.slow, ease: ease.outExpo },
  },
};

export const stagger = (step = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: step, delayChildren: delay } },
});

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.page, ease: ease.outExpo } },
  exit: { opacity: 0, y: -4, transition: { duration: duration.fast } },
};

export const press = { whileTap: { scale: 0.97 }, transition: spring.snappy } as const;

export const shake: TargetAndTransition = { x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.35 } };

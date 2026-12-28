"use client";

import { RiMoonClearLine, RiSunLine } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { spring } from "@/lib/motion";

const subscribe = () => () => {};

/** Toggle tema terang/gelap dengan morph ikon matahari ↔ bulan (Skill.md §6.3). */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // Hindari mismatch hidrasi: tema baru diketahui di client
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn("relative overflow-hidden", className)}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={isDark ? "moon" : "sun"}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={spring.snappy}
          className="inline-flex"
          aria-hidden
        >
          {isDark ? <RiMoonClearLine size={19} /> : <RiSunLine size={19} />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

"use client";

import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Children, isValidElement, type ReactNode } from "react";

import { spring } from "@/lib/motion";

type AnimatedListProps = {
  children: ReactNode;
  className?: string;
  /** Jeda antar item saat masuk (detik). */
  stagger?: number;
  /** Tampilkan gradien pudar di bawah bila daftar terpotong. */
  fadeBottom?: boolean;
  as?: "ul" | "ol" | "div";
};

/**
 * Animated List (terinspirasi React Bits). Setiap child WAJIB punya `key` stabil
 * agar animasi masuk/keluar & reorder (layout) berjalan benar.
 */
export function AnimatedList({
  children,
  className,
  stagger = 0.06,
  fadeBottom = false,
  as = "ul",
}: AnimatedListProps) {
  const reduce = useReducedMotion() ?? false;
  const items = Children.toArray(children).filter(isValidElement);
  const Wrapper = as === "div" ? motion.div : as === "ol" ? motion.ol : motion.ul;
  const Item = as === "div" ? motion.div : motion.li;

  return (
    <div className={cn("relative", fadeBottom && "overflow-hidden")}>
      <Wrapper className={cn("flex flex-col gap-2", className)}>
        <AnimatePresence initial={!reduce} mode="popLayout">
          {items.map((child, i) => (
            <Item
              key={child.key ?? i}
              layout={!reduce}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { ...spring.smooth, delay: i * stagger } }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
            >
              {child}
            </Item>
          ))}
        </AnimatePresence>
      </Wrapper>
      {fadeBottom && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-card to-transparent"
        />
      )}
    </div>
  );
}

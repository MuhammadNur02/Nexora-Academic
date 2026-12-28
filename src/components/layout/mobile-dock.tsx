"use client";

import { cn } from "cn";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { isNavActive, visibleNav, type UserRole } from "@/config/nav";

const BAR_H = 72;
/** Jarak tepi kiri/kanan isi bar — memberi ruang lengkung ujung + lekukan. */
const PAD_X = 52;
/** Titik tengah lekukan paling dekat ke tepi (radius ujung 36 + bahu lekukan 44,6). */
const NOTCH_MIN = 80.6;

/**
 * Bentuk bar dengan lekukan di atas item aktif (path desain Pen "Nav Shape"):
 * ujung membulat r36, bahu lekukan 11px, busur r34 selebar 66px.
 */
export function notchPath(width: number, cx: number): string {
  const c = Math.min(Math.max(cx, NOTCH_MIN), width - NOTCH_MIN);
  const left = c - 44.6 - 36;
  const right = width - 36 - (c + 44);
  return [
    "M0 36c0-19.9 16.1-36 36-36",
    `l${left.toFixed(2)} 0`,
    "c8 0 9.5 4 11 10a34 34 0 0 0 66 0c1.5-6 3-10 11-10",
    `l${right.toFixed(2)} 0`,
    "c19.9 0 36 16.1 36 36 0 19.9-16.1 36-36 36",
    `l${-(width - 72)} 0`,
    "c-19.9 0-36-16.1-36-36z",
  ].join("");
}

/** Bottom nav mobile (< md) berlekuk: lingkaran aktif menonjol 24px & bergeser mengikuti menu aktif. */
export function MobileDock({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const items = visibleNav(role)
    .filter((i) => i.dock)
    .slice(0, 5);
  const activeIndex = items.findIndex((i) => isNavActive(pathname, i));

  const barRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(366);
  const reduce = useReducedMotion() ?? false;
  const patternId = useId();

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const itemW = (width - PAD_X * 2) / Math.max(items.length, 1);
  const target = activeIndex < 0 ? width / 2 : PAD_X + (activeIndex + 0.5) * itemW;
  const cx = useSpring(target, { stiffness: 420, damping: 34, mass: 0.6 });
  useEffect(() => {
    if (reduce) cx.jump(target);
    else cx.set(target);
  }, [target, reduce, cx]);
  const d = useTransform(cx, (x) => notchPath(width, x));
  const circleX = useTransform(cx, (x) => x - 28);

  if (items.length < 2) return null;
  const active = activeIndex >= 0 ? items[activeIndex] : undefined;
  const ActiveIcon = active?.activeIcon;

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),12px)] z-40 mx-auto max-w-[420px] md:hidden"
    >
      <div ref={barRef} className="relative" style={{ height: BAR_H }}>
        <svg
          aria-hidden
          width={width}
          height={BAR_H}
          viewBox={`0 0 ${width} ${BAR_H}`}
          className="absolute inset-0 overflow-visible drop-shadow-[0_10px_28px_rgba(12,13,16,0.25)] dark:drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
        >
          <defs>
            <pattern id={patternId} width="9" height="9" patternUnits="userSpaceOnUse">
              <circle cx="4.5" cy="4.5" r="1" fill="white" fillOpacity="0.16" />
            </pattern>
          </defs>
          <motion.path d={d} className="fill-ink dark:fill-ember dark:stroke-gold-300/50" strokeWidth={1.2} />
          <motion.path d={d} fill={`url(#${patternId})`} className="hidden dark:block" />
        </svg>

        {active && ActiveIcon && (
          <motion.span
            aria-hidden
            style={{ x: circleX }}
            className="absolute -top-6 left-0 flex size-14 items-center justify-center rounded-full border-[1.5px] border-gold/55 bg-ink-raised text-gold shadow-[0_6px_14px_rgba(0,0,0,0.3)] dark:border-[2.5px] dark:border-white/25 dark:bg-ink"
          >
            <ActiveIcon size={23} />
          </motion.span>
        )}

        <ul className="relative flex h-full" style={{ paddingInline: PAD_X }}>
          {items.map((item, i) => {
            const on = i === activeIndex;
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-full flex-col items-center justify-end gap-1.5 pb-[13px] text-[10px] tracking-[-0.02em] outline-none focus-visible:[&>span]:underline",
                    on
                      ? "font-bold text-gold dark:font-extrabold dark:text-ink"
                      : "font-medium text-white/45 hover:text-white/80 dark:font-semibold dark:text-white/90",
                  )}
                >
                  {on ? (
                    <span aria-hidden className="h-[21px]" />
                  ) : (
                    <Icon size={21} aria-hidden className="dark:text-white" />
                  )}
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

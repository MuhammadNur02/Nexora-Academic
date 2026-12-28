"use client";

import { RiArrowRightLine, RiCloseLine, RiMenuLine } from "@remixicon/react";
import { cn } from "cn";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { LogoTile } from "@/components/layout/brand-logo";
import { siteConfig } from "@/config/site";

const NAV = [
  { id: "fitur", label: "Fitur" },
  { id: "peran", label: "Mahasiswa & Dosen" },
  { id: "mulai", label: "Mulai" },
] as const;
type SectionId = (typeof NAV)[number]["id"];

/** Jarak scroll (px) tempat navbar berubah penuh dari transparan menjadi kapsul. */
const MORPH_RANGE = 160;

const noopSubscribe = () => () => {};

/**
 * Navbar landing: satu elemen tetap (fixed) yang berubah halus mengikuti scroll — di atas foto
 * hero transparan selebar konten (1200px), lalu menyempit menjadi kapsul hitam 980px dengan
 * tab bagian aktif. Di-portal ke <body> karena hero memakai `isolate`, sehingga z-index di
 * dalamnya tidak bisa mengungguli bagian halaman berikutnya. Mobile: tombol menu membuka daftar.
 */
export function LandingNav() {
  const reduce = useReducedMotion() ?? false;
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<SectionId | null>(null);
  const [open, setOpen] = useState(false);

  const { scrollY } = useScroll();
  const raw = useTransform(scrollY, [0, MORPH_RANGE], [0, 1], { clamp: true });
  const smooth = useSpring(raw, { stiffness: 260, damping: 34, mass: 0.6 });
  const p = reduce ? raw : smooth;

  const maxWidth = useTransform(p, [0, 1], [1200, 980]);
  const height = useTransform(p, [0, 1], [44, 64]);
  const padX = useTransform(p, [0, 1], [0, 10]);
  const top = useTransform(p, [0, 1], [24, 14]);
  const subtitleOpacity = useTransform(p, [0, 0.5], [1, 0]);
  const subtitleHeight = useTransform(p, [0, 0.6], [16, 0]);

  useMotionValueEvent(raw, "change", (v) => setScrolled(v > 0.5));

  useEffect(() => {
    // Halaman dimuat ulang di tengah scroll: langsung tampil sebagai kapsul.
    const raf = requestAnimationFrame(() => setScrolled(window.scrollY > MORPH_RANGE / 2));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionId);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const n of NAV) {
      const el = document.getElementById(n.id);
      if (el) io.observe(el);
    }
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const bar = (
    <motion.div
      style={{ paddingTop: top }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-5 md:px-10 lg:px-[120px]"
    >
      <motion.header
        style={{ maxWidth, height, paddingLeft: padX, paddingRight: padX }}
        className="pointer-events-auto relative isolate mx-auto flex w-full items-center justify-between gap-2 rounded-full sm:gap-3 lg:gap-6"
      >
        {/* Latar kapsul: muncul bertahap sesuai scroll */}
        <motion.span
          aria-hidden
          style={{ opacity: p }}
          className="absolute inset-0 -z-10 rounded-full border border-white/8 bg-ink/95 shadow-[0_14px_36px_rgba(12,13,16,0.25)] backdrop-blur-xl"
        />

        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 rounded-full sm:gap-3 sm:pr-2"
          data-nexora-zone
        >
          <LogoTile size={44} bordered />
          {/* Mobile: di kapsul cukup logo agar tombol Masuk & menu tidak bertumpuk */}
          <span
            className={cn("flex min-w-0 flex-col justify-center leading-none", scrolled && "max-sm:hidden")}
          >
            <span className="truncate font-display text-[17px] font-semibold text-white">
              {siteConfig.shortName}
            </span>
            <motion.span
              style={{ opacity: subtitleOpacity, height: subtitleHeight }}
              className="block truncate pt-1 text-[11px] text-white/70 sm:text-[12px]"
            >
              {siteConfig.university}
            </motion.span>
          </span>
        </a>

        <nav aria-label="Navigasi landing" className="relative hidden items-center gap-1 p-1 lg:flex">
          <motion.span
            aria-hidden
            style={{ opacity: p }}
            className="absolute inset-0 rounded-full bg-white/5"
          />
          {NAV.map((n) => {
            const isActive = scrolled && active === n.id;
            return (
              <a
                key={n.id}
                href={`#${n.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative h-8 rounded-full px-4 text-[14px] leading-8 whitespace-nowrap transition-colors",
                  isActive ? "font-semibold text-ink" : "font-medium text-white/85 hover:text-white",
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="landing-nav-active"
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-white"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{n.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/login"
            className={cn(
              "inline-flex items-center gap-1.5 border transition-all duration-500 ease-out-expo",
              scrolled
                ? "h-11 rounded-full border-primary-border bg-primary px-4 text-[14px] font-semibold text-primary-foreground shadow-[0_4px_12px_color-mix(in_srgb,var(--primary)_20%,transparent)] hover:bg-primary-hover sm:px-5"
                : "h-9 rounded-lg border-transparent bg-white px-3 text-[13px] font-medium text-ink hover:bg-white/90 sm:px-3.5",
            )}
          >
            Masuk
            <RiArrowRightLine
              size={16}
              aria-hidden
              className={cn(
                "transition-all duration-500 ease-out-expo",
                scrolled ? "w-4 opacity-100 max-[359px]:hidden" : "-ml-1.5 w-0 opacity-0",
              )}
            />
          </Link>
          <button
            type="button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            aria-controls="landing-menu"
            onClick={() => setOpen((v) => !v)}
            className="flex size-10 items-center justify-center rounded-full border border-white/16 bg-white/12 text-white backdrop-blur-md lg:hidden"
          >
            {open ? <RiCloseLine size={20} aria-hidden /> : <RiMenuLine size={20} aria-hidden />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.nav
              id="landing-menu"
              aria-label="Menu landing"
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              className="absolute inset-x-0 top-full mt-3 rounded-3xl border border-white/10 bg-ink/95 p-2 shadow-elevated backdrop-blur-xl lg:hidden"
            >
              {NAV.map((n) => (
                <a
                  key={n.id}
                  href={`#${n.id}`}
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center rounded-2xl px-4 text-[15px] font-medium text-white/85 hover:bg-white/8 hover:text-white"
                >
                  {n.label}
                </a>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>
    </motion.div>
  );

  return (
    <>
      {/* Penahan tempat navbar di alur hero (navbar aslinya fixed di <body>) */}
      <div aria-hidden className="h-11" />
      {/* SSR: dirender di tempat (tetap terlihat & terindeks); setelah hidrasi dipindah ke <body> */}
      {mounted ? createPortal(bar, document.body) : bar}
    </>
  );
}

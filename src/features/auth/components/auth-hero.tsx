"use client";

import { RiBarChartBoxLine, RiFileList3Line, RiQrScan2Line } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { NexoraLogoLive } from "@/components/brand/nexora-logo-live";
import { siteConfig } from "@/config/site";

const POINTS = [
  { icon: RiQrScan2Line, label: "Absensi QR" },
  { icon: RiFileList3Line, label: "KRS daring" },
  { icon: RiBarChartBoxLine, label: "Nilai terkini" },
];

const SLIDES = [
  { src: "/images/campus/login-lobi-2560.webp", label: "Lobi kampus" },
  { src: "/images/campus/hero-siang-2560.webp", label: "Kampus di siang hari" },
  { src: "/images/campus/perpustakaan-2560.webp", label: "Perpustakaan" },
  { src: "/images/campus/mahasiswa-diskusi-2560.webp", label: "Mahasiswa berdiskusi" },
] as const;

const INTERVAL_MS = 6500;

/**
 * Panel foto auth (desain "01 Login"): kartu foto membulat 28px dengan carousel 4 foto kampus
 * (ganti tiap 6,5 dtk, berhenti saat kursor di atasnya / kurangi animasi), logo Nexora hidup,
 * dan copy. Mobile: foto 300px dengan judul singkat.
 */
export function AuthHero({ variant }: { variant: "desktop" | "mobile" }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const desktop = variant === "desktop";

  useEffect(() => {
    if (!desktop || reduce || paused) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [desktop, reduce, paused]);

  if (!desktop) {
    return (
      <div className="relative h-[300px] overflow-hidden bg-ink lg:hidden">
        {/* Tersembunyi di desktop: tanpa preload (priority) agar tak mengunduh dua kali; sizes kecil di lg */}
        <Image
          src={SLIDES[0].src}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1024px) 1px, 100vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,13,16,0.2)_0%,rgba(12,13,16,0)_30%,rgba(12,13,16,0.8)_100%)]"
        />
        <div className="relative flex h-full flex-col justify-end gap-2.5 px-6 pb-14">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold uppercase">
            {siteConfig.university}
          </p>
          <p className="font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em] text-white">
            Layanan akademik terpadu.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden p-4 lg:block lg:pr-0">
      <section
        aria-roledescription="carousel"
        aria-label="Foto kampus"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        className="relative h-full min-h-[640px] overflow-hidden rounded-[28px] bg-ink"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            aria-hidden
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 1.1, ease: "easeInOut" }}
          >
            <Image
              src={(SLIDES[index] ?? SLIDES[0]).src}
              alt=""
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 56vw, 1px"
              className={cn("object-cover", !reduce && "animate-kenburns")}
            />
          </motion.div>
        </AnimatePresence>
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,13,16,0.25)_0%,rgba(12,13,16,0)_25%,rgba(12,13,16,0.7)_52%,rgba(12,13,16,0.95)_100%)]"
        />

        <div className="relative flex h-full flex-col justify-between p-14 text-white">
          <div className="flex items-start justify-between gap-6">
            <p className="flex h-9 w-fit items-center rounded-full border border-white/20 bg-ink/25 px-4 text-[13px] font-semibold backdrop-blur-lg">
              Portal akademik resmi {siteConfig.university}
            </p>
            <NexoraLogoLive width={120} className="-mt-2 drop-shadow-[0_12px_30px_rgba(0,0,0,0.45)]" />
          </div>

          <div className="space-y-8">
            <div className="max-w-[540px] space-y-5">
              <p className="animate-fade-up text-[12px] font-semibold tracking-[0.2em] text-gold uppercase">
                {siteConfig.university}
              </p>
              <h2 className="animate-fade-up font-display text-[48px] leading-[1.08] font-semibold tracking-[-0.02em] [animation-delay:80ms]">
                Layanan akademik terpadu, dari KRS hingga wisuda.
              </h2>
              <p className="animate-fade-up text-[16px] leading-relaxed text-white/85 [animation-delay:160ms]">
                Akses perkuliahan, absensi, tugas, dan nilai melalui satu akun kampus, kapan saja dan di mana
                saja.
              </p>
              <ul className="flex flex-wrap gap-6 pt-4">
                {POINTS.map((p, i) => (
                  <li
                    key={p.label}
                    className="flex animate-fade-up items-center gap-2.5 text-[14px] font-semibold"
                    style={{ animationDelay: `${240 + i * 60}ms` }}
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-white/12">
                      <p.icon size={16} aria-hidden className="text-white/80" />
                    </span>
                    {p.label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex h-[18px] w-fit items-center gap-1.5 rounded-full bg-ink/35 px-2.5 backdrop-blur-md">
              {SLIDES.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`Foto ${i + 1}: ${s.label}`}
                  aria-current={i === index || undefined}
                  onClick={() => setIndex(i)}
                  className={cn(
                    "h-1.5 rounded-[4px] transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-white",
                    "relative before:absolute before:-inset-2",
                    i === index ? "w-5 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

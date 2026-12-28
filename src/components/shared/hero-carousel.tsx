"use client";

import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

import type { HeroImage } from "./hero-banner";

export type HeroSlide = {
  id: string;
  image: HeroImage;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

const INTERVAL_MS = 7000;

/**
 * Hero dashboard berfoto (desain "04 Dashboard"): slide berganti tiap 7 dtk (berhenti saat kursor /
 * fokus di dalamnya, atau bila kurangi animasi), dots + tombol sebelumnya/berikutnya. Judul slide
 * pertama adalah <h1> halaman; slide lain memakai <h2>.
 */
export function HeroCarousel({ slides, className }: { slides: HeroSlide[]; className?: string }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const slide = slides[index] ?? slides[0];

  useEffect(() => {
    if (reduce || paused || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [reduce, paused, count]);

  if (!slide) return null;
  const go = (d: number) => setIndex((i) => (i + d + count) % count);
  const Heading = index === 0 ? "h1" : "h2";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Sorotan akademik"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "relative isolate overflow-hidden rounded-3xl bg-ink text-white shadow-[0_12px_32px_rgba(20,22,27,0.12)]",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={slide.id}
          aria-hidden
          className="absolute inset-0 -z-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.8 }}
        >
          <Image
            src={`/images/campus/${slide.image}-1280.webp`}
            alt=""
            fill
            priority={index === 0}
            sizes="(min-width: 768px) 75vw, 100vw"
            className="object-cover"
          />
        </motion.div>
      </AnimatePresence>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(12,13,16,0.8)_0%,rgba(12,13,16,0.5)_42%,rgba(12,13,16,0)_75%),linear-gradient(0deg,rgba(12,13,16,0.35)_0%,rgba(12,13,16,0)_45%)] max-md:bg-[linear-gradient(90deg,rgba(12,13,16,0.8)_0%,rgba(12,13,16,0.5)_42%,rgba(12,13,16,0)_75%),linear-gradient(180deg,rgba(12,13,16,0)_0%,rgba(12,13,16,0.85)_75%)]"
      />

      <div
        aria-live={paused ? "polite" : "off"}
        aria-atomic
        aria-roledescription="slide"
        aria-label={`${index + 1} dari ${count}`}
        className="flex min-h-[324px] flex-col justify-end gap-3.5 px-5 pt-24 pb-5 md:min-h-[188px] md:flex-row md:items-center md:justify-between md:gap-6 md:px-10 md:py-8"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={`t-${slide.id}`}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="max-w-[440px] space-y-2"
          >
            {slide.eyebrow && <p className="text-[13px] font-medium text-white/85">{slide.eyebrow}</p>}
            <Heading className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em] md:text-[40px]">
              {slide.title}
            </Heading>
            {slide.description && <p className="text-[15px] text-white/90">{slide.description}</p>}
          </motion.div>
        </AnimatePresence>
        {slide.action && <div className="shrink-0 md:-mt-2">{slide.action}</div>}
      </div>

      {count > 1 && (
        <div className="absolute right-5 bottom-7 flex items-center gap-3 md:right-7 md:bottom-[18px]">
          <div className="flex h-[18px] items-center gap-1.5 rounded-full bg-ink/35 px-2.5 backdrop-blur-md">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Tampilkan sorotan ${i + 1}`}
                aria-current={i === index || undefined}
                onClick={() => setIndex(i)}
                className={cn(
                  "relative h-1.5 rounded-[4px] transition-all duration-300 outline-none before:absolute before:-inset-2 focus-visible:ring-2 focus-visible:ring-white",
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Sorotan sebelumnya"
            onClick={() => go(-1)}
            className="hidden size-8 items-center justify-center rounded-full border border-white/20 bg-ink/35 backdrop-blur-md transition-colors hover:bg-ink/55 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none md:flex"
          >
            <RiArrowLeftSLine size={16} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Sorotan berikutnya"
            onClick={() => go(1)}
            className="hidden size-8 items-center justify-center rounded-full border border-white/20 bg-ink/35 backdrop-blur-md transition-colors hover:bg-ink/55 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none md:flex"
          >
            <RiArrowRightSLine size={16} aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}

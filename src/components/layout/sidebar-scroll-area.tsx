"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef } from "react";

/** Jarak (px) pudar tepi atas/bawah saat masih ada isi tersembunyi. */
const FADE = 28;
/** Faktor lerp per frame (~60 fps): makin besar makin cepat mengejar target. */
const EASE = 0.16;
const LINE_PX = 16;

/**
 * Area gulir menu sidebar: roda mouse digulir halus (lerp, ala Lenis), scrollbar bawaan
 * disembunyikan & diganti thumb tipis yang muncul saat menggulir/hover (bisa diseret), serta
 * pudar tepi atas/bawah. Keyboard, sentuh, dan "kurangi animasi" tetap memakai gulir bawaan.
 * Semua pembaruan per frame menulis langsung ke DOM — tanpa re-render React.
 */
export function SidebarScrollArea({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const scrollerRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollerRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target = el.scrollTop;
    let raf = 0;
    let hideTimer = 0;
    let animating = false;

    const max = () => Math.max(0, el.scrollHeight - el.clientHeight);

    const paint = () => {
      const m = max();
      const top = el.scrollTop;
      el.style.setProperty("--fade-top", `${top > 1 ? FADE : 0}px`);
      el.style.setProperty("--fade-bottom", `${top < m - 1 ? FADE : 0}px`);
      track.dataset.scrollable = m > 0 ? "true" : "false";
      if (m <= 0) return;
      const trackH = track.clientHeight;
      const h = Math.max(28, (el.clientHeight / el.scrollHeight) * trackH);
      thumb.style.height = `${h}px`;
      thumb.style.transform = `translateY(${(top / m) * (trackH - h)}px)`;
    };

    const flash = () => {
      track.dataset.active = "true";
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        track.dataset.active = "false";
      }, 900);
    };

    const step = () => {
      const diff = target - el.scrollTop;
      if (Math.abs(diff) <= 1) {
        el.scrollTop = target;
        animating = false;
        raf = 0;
        return;
      }
      // Browser membulatkan scrollTop ke piksel: langkah < 1px hilang → paksa minimal 1px.
      const before = el.scrollTop;
      const move = diff * EASE;
      el.scrollTop += Math.abs(move) < 1 ? Math.sign(diff) : move;
      if (el.scrollTop === before) {
        // Tidak bisa bergerak lagi (batas berubah, mis. ukuran area menyusut) → berhenti.
        target = before;
        animating = false;
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (reduce.matches || e.ctrlKey || max() <= 0) return;
      const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? el.clientHeight : 1;
      const dy = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0) * unit;
      if (dy === 0) return;
      e.preventDefault();
      if (!animating) target = el.scrollTop;
      target = Math.min(max(), Math.max(0, target + dy));
      animating = true;
      if (!raf) raf = requestAnimationFrame(step);
    };

    const onScroll = () => {
      if (!animating) target = el.scrollTop;
      paint();
      flash();
    };

    // Seret thumb.
    let dragStartY = 0;
    let dragStartTop = 0;
    const onPointerMove = (e: PointerEvent) => {
      const m = max();
      const room = track.clientHeight - thumb.clientHeight;
      if (room <= 0) return;
      animating = false;
      el.scrollTop = dragStartTop + ((e.clientY - dragStartY) / room) * m;
    };
    const onPointerUp = (e: PointerEvent) => {
      thumb.releasePointerCapture(e.pointerId);
      thumb.removeEventListener("pointermove", onPointerMove);
      thumb.removeEventListener("pointerup", onPointerUp);
      track.dataset.dragging = "false";
    };
    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      dragStartY = e.clientY;
      dragStartTop = el.scrollTop;
      thumb.setPointerCapture(e.pointerId);
      thumb.addEventListener("pointermove", onPointerMove);
      thumb.addEventListener("pointerup", onPointerUp);
      track.dataset.dragging = "true";
    };

    // Menu aktif langsung terlihat saat pertama dimuat.
    const active = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) {
      const a = active.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      if (a.top < b.top || a.bottom > b.bottom) {
        el.scrollTop += a.top - b.top - (b.height - a.height) / 2;
        target = el.scrollTop;
      }
    }

    const ro = new ResizeObserver(paint);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    paint();

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll, { passive: true });
    thumb.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hideTimer);
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
      thumb.removeEventListener("pointerdown", onPointerDown);
      thumb.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div className={cn("group/scroll relative min-h-0 flex-1", className)}>
      <nav
        ref={scrollerRef}
        aria-label={label}
        className="sidebar-scroll h-full overflow-y-auto overscroll-contain px-1"
      >
        {children}
      </nav>
      <div
        ref={trackRef}
        aria-hidden
        data-scrollable="false"
        className={cn(
          "pointer-events-none absolute top-1 right-0 bottom-1 w-[5px] opacity-0 transition-opacity duration-500",
          "data-[scrollable=true]:group-hover/scroll:opacity-100 data-[scrollable=true]:data-[active=true]:opacity-100 data-[scrollable=true]:data-[dragging=true]:opacity-100",
        )}
      >
        <div
          ref={thumbRef}
          className="pointer-events-auto w-full cursor-grab touch-none rounded-full bg-white/20 transition-colors duration-200 will-change-transform hover:bg-white/40 active:cursor-grabbing active:bg-white/50"
        />
      </div>
    </div>
  );
}

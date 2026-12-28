"use client";

import { cn } from "cn";
import Image from "next/image";
import { useEffect, useRef } from "react";

import { siteConfig } from "@/config/site";

const VARS = ["--tilt-x", "--tilt-y", "--lift", "--shine-x", "--shine-o"] as const;

function clamp(x: number, a: number, b: number) {
  return Math.min(b, Math.max(a, x));
}
function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Logo Nexora varian mini (< 120 px, sidebar/topbar): miring 3D mengikuti kursor + pita kilau.
 * Zona gerak = elemen `[data-nexora-zone]` terdekat. Tanpa efek saat `prefers-reduced-motion`.
 */
export function NexoraLogoMini({ height, priority = false }: { height: number; priority?: boolean }) {
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const zone = el.closest<HTMLElement>("[data-nexora-zone]") ?? el.parentElement ?? el;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) / (r.width * 2.2);
      let dy = (e.clientY - (r.top + r.height / 2)) / (r.height * 2.2);
      const near = 1 - smoothstep(0.35, 1.2, Math.hypot(dx, dy));
      dx = clamp(dx, -1, 1) * near;
      dy = clamp(dy, -1, 1) * near;
      el.style.setProperty("--tilt-x", `${(-dy * 14).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(dx * 14).toFixed(2)}deg`);
      el.style.setProperty("--lift", (1 + 0.05 * near).toFixed(3));
      el.style.setProperty("--shine-x", `${(50 + dx * 60).toFixed(1)}%`);
      el.style.setProperty("--shine-o", (0.55 * near).toFixed(3));
    };
    const leave = () => {
      for (const v of VARS) el.style.removeProperty(v);
    };
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
    };
  }, []);

  const width = Math.round(height * siteConfig.logo.markRatio);
  return (
    <span
      ref={wrapRef}
      className={cn(
        "nexora-logo-mini relative inline-block will-change-transform",
        "[transform:perspective(240px)_rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))_scale(var(--lift,1))]",
        "transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]",
      )}
    >
      <Image
        src={siteConfig.logo.mark}
        alt={siteConfig.university}
        width={width}
        height={height}
        style={{ height, width: "auto" }}
        priority={priority}
        className="block"
      />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[4px] mix-blend-soft-light transition-opacity duration-300",
          "bg-[linear-gradient(110deg,transparent_35%,rgba(255,250,240,0.9)_50%,transparent_65%)] bg-[length:250%_100%]",
          "[background-position:var(--shine-x,120%)_0] opacity-[var(--shine-o,0)]",
        )}
      />
    </span>
  );
}

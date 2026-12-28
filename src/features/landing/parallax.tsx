import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";

/*
 * Parallax landing memakai CSS scroll-driven animation (kelas `parallax-*` di globals.css):
 * dijalankan browser di thread compositor sehingga selaras dengan scroll — tidak bergetar
 * seperti efek yang digeser JavaScript (selalu tertinggal satu frame). Browser tanpa dukungan
 * `animation-timeline` dan preferensi "kurangi animasi" → tampil diam.
 */

/**
 * Lapisan parallax hero: bergeser `speed` × 1.000px selama 1.000px scroll pertama (negatif =
 * naik lebih cepat dari halaman) dan memudar bila `fade`.
 */
export function HeroLayer({
  children,
  className,
  speed,
  fade = false,
}: {
  children: ReactNode;
  className?: string;
  speed: number;
  fade?: boolean;
}) {
  const style = {
    "--parallax-shift": `${Math.round(speed * 1000)}px`,
    "--parallax-fade": fade ? "0.15" : "1",
  } as CSSProperties;
  return (
    <div className={cn("parallax-hero-layer", className)} style={style}>
      {children}
    </div>
  );
}

/**
 * Media latar (gambar `fill`) yang bergeser pelan di dalam kartunya selama kartu melintasi
 * viewport. Wadah induk harus `relative overflow-hidden`; media dibuat 24% lebih tinggi agar
 * tepinya tidak pernah terlihat.
 */
export function ParallaxMedia({
  children,
  className,
  distance = 10,
}: {
  children: ReactNode;
  className?: string;
  /** Pergeseran maksimum (% tinggi media) ke atas/bawah. */
  distance?: number;
}) {
  return (
    <div
      aria-hidden
      className={cn("parallax-media", className ?? "absolute inset-0")}
      style={{ "--parallax-distance": `${distance}%` } as CSSProperties}
    >
      <div className="absolute inset-x-0 -inset-y-[12%]">{children}</div>
    </div>
  );
}

import { cn } from "cn";
import type { ReactNode } from "react";

type ShinyTextProps = {
  children: ReactNode;
  className?: string;
  /** Warna dasar teks (token CSS). Default: warna brand sesuai tema. */
  color?: string;
  /** Warna kilau. */
  shine?: string;
  /** Durasi satu kilau (detik). */
  speed?: number;
};

/**
 * Shiny Text (terinspirasi React Bits) — CSS murni sehingga aman di Server Component.
 * Kilau berhenti otomatis saat prefers-reduced-motion (globals.css). Maks. 1 per layar.
 */
export function ShinyText({
  children,
  className,
  color = "var(--brand-text)",
  shine = "color-mix(in srgb, var(--brand-text) 30%, white)",
  speed = 3,
}: ShinyTextProps) {
  return (
    <span
      className={cn("animate-shine bg-clip-text text-transparent", className)}
      style={{
        backgroundImage: `linear-gradient(110deg, ${color} 35%, ${shine} 50%, ${color} 65%)`,
        backgroundSize: "200% 100%",
        animationDuration: `${speed}s`,
      }}
    >
      {children}
    </span>
  );
}

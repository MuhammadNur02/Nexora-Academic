import { cn } from "cn";
import type { ReactNode } from "react";

import { NexoraLogoMini } from "@/components/brand/nexora-logo-mini";
import { siteConfig } from "@/config/site";

/**
 * Logo aplikasi: logo phoenix Nexora (berkas apa adanya, tidak digambar ulang) di atas tile hitam,
 * + wordmark Fraunces. `tone="inverse"` untuk latar gelap (sidebar, foto). Logo mini miring 3D +
 * berkilau saat kursor mendekat (zona = seluruh BrandLogo).
 */
export function BrandLogo({
  className,
  compact = false,
  tone = "default",
  subtitle,
  size = 42,
}: {
  className?: string;
  compact?: boolean;
  tone?: "default" | "inverse";
  subtitle?: ReactNode;
  /** Sisi tile logo (px): 42 di sidebar/topbar, 44 di login/landing. */
  size?: number;
}) {
  const inverse = tone === "inverse";
  return (
    <span data-nexora-zone className={cn("inline-flex items-center gap-3", className)}>
      <LogoTile size={size} bordered={inverse} />
      {!compact && (
        <span className="flex flex-col gap-1 leading-none">
          <span
            className={cn(
              "font-display font-semibold",
              size >= 44 ? "text-[18px]" : "text-[16px]",
              inverse ? "text-white" : "text-foreground",
            )}
          >
            {siteConfig.shortName}
          </span>
          <span className={cn("text-[12px]", inverse ? "text-white/45" : "text-muted-foreground")}>
            {subtitle ?? siteConfig.university}
          </span>
        </span>
      )}
      {compact && <span className="sr-only">{siteConfig.name}</span>}
    </span>
  );
}

/**
 * Tile hitam berisi logo (spesifikasi desain): radius 30% sisi, logo 80% tinggi tile.
 * Terang: garis 1px ink + bayangan 0 3 8 ink/16. Gelap (atau `bordered` di atas latar gelap):
 * garis putih/14, tanpa bayangan.
 */
export function LogoTile({
  size = 42,
  markHeight,
  bordered = false,
  className,
}: {
  size?: number;
  markHeight?: number;
  bordered?: boolean;
  className?: string;
}) {
  const h = markHeight ?? Math.round(size * 0.8);
  return (
    <span
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
      className={cn(
        "flex shrink-0 items-center justify-center border bg-ink",
        bordered
          ? "border-white/14"
          : "border-ink shadow-[0_3px_8px_rgba(12,13,16,0.16)] dark:border-white/14 dark:shadow-none",
        className,
      )}
    >
      <NexoraLogoMini height={h} priority />
    </span>
  );
}

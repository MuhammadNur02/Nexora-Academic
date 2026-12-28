import { RiArrowDownLine, RiArrowUpLine, type RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import type { ReactNode } from "react";

import { CountUp } from "@/components/reactbits/count-up";

type StatTileProps = {
  label: string;
  value: number | null;
  decimals?: number;
  suffix?: string;
  icon: RemixiconComponentType;
  /** Selisih terhadap periode sebelumnya; null = tidak ditampilkan. */
  delta?: number | null;
  deltaDecimals?: number;
  hint?: ReactNode;
  className?: string;
  /** Teks pengganti saat value null. */
  emptyLabel?: string;
  /**
   * Nada chip ikon. `inverse` = tile gelap (desain "IPK Kumulatif"): pasang juga
   * `inverseTileClass` pada kartu pembungkusnya.
   */
  tone?: StatTone;
};

export type StatTone = "brand" | "gold" | "navy" | "green" | "inverse";

/** Kelas kartu untuk tile `inverse`: hitam di mode terang, terang di mode gelap. */
export const inverseTileClass = "border-white/8 bg-inverse text-inverse-foreground dark:border-transparent";

const chipClass: Record<StatTone, string> = {
  brand: "bg-brand-soft text-brand",
  gold: "bg-gold-soft text-gold-text",
  navy: "bg-info-soft text-info",
  green: "bg-success-soft text-success",
  inverse: "bg-gold text-white",
};

/** Stat Tile (desain "04 Dashboard"): label + chip ikon 36px, angka display 40px, petunjuk. */
export function StatTile({
  label,
  value,
  decimals = 0,
  suffix,
  icon: Icon,
  delta,
  deltaDecimals = 2,
  hint,
  className,
  emptyLabel = "–",
  tone = "brand",
}: StatTileProps) {
  const up = (delta ?? 0) >= 0;
  const inverse = tone === "inverse";
  const muted = inverse ? "text-inverse-muted" : "text-muted-foreground";
  return (
    <div className={cn("flex h-full min-h-[157px] flex-col justify-between gap-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className={cn("text-[13px] font-medium", muted)}>{label}</span>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", chipClass[tone])}>
          <Icon size={20} aria-hidden />
        </span>
      </div>
      <div className="space-y-1.5">
        <p className="font-display text-[40px] leading-none font-semibold tracking-[-0.035em] tabular-nums">
          {value == null ? (
            <span className={muted}>{emptyLabel}</span>
          ) : (
            <CountUp value={value} decimals={decimals} {...(suffix ? { suffix } : {})} />
          )}
        </p>
        <div className={cn("flex flex-wrap items-center gap-2 text-[13px]", muted)}>
          {delta != null && delta !== 0 && (
            <span
              className={cn(
                "inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-xs font-medium tabular-nums",
                up ? "bg-success-soft text-success" : "bg-danger-soft text-destructive",
              )}
            >
              {up ? <RiArrowUpLine size={12} aria-hidden /> : <RiArrowDownLine size={12} aria-hidden />}
              {new Intl.NumberFormat("id-ID", {
                minimumFractionDigits: deltaDecimals,
                maximumFractionDigits: deltaDecimals,
              }).format(Math.abs(delta))}
            </span>
          )}
          {hint}
        </div>
      </div>
    </div>
  );
}

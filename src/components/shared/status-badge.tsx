import {
  RiArrowGoBackLine,
  RiCheckboxCircleLine,
  RiCheckLine,
  RiCloseCircleLine,
  RiDraftLine,
  RiFirstAidKitLine,
  RiMailSendLine,
  RiMedalLine,
  RiSendPlaneLine,
  RiShieldCheckLine,
  RiTimeLine,
  RiTimerFlashLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import { cn } from "cn";

export type BadgeTone =
  "success" | "warning" | "danger" | "info" | "neutral" | "brand" | "highlight" | "navy" | "gold";

const toneClass: Record<BadgeTone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-destructive",
  info: "bg-info-soft text-info",
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-brand-soft text-brand",
  highlight: "bg-gold text-gold-foreground",
  navy: "bg-navy-soft text-navy",
  gold: "bg-gold-soft text-gold-text",
};

type StatusDef = { label: string; tone: BadgeTone; icon: RemixiconComponentType };

/** Pemetaan status domain — WAJIB konsisten di seluruh aplikasi (Skill.md §2.3). */
export const statusMap = {
  submission: {
    pending: { label: "Belum dikumpulkan", tone: "neutral", icon: RiTimeLine },
    submitted: { label: "Terkumpul", tone: "info", icon: RiCheckLine },
    late: { label: "Terlambat", tone: "warning", icon: RiTimerFlashLine },
    graded: { label: "Dinilai", tone: "success", icon: RiMedalLine },
  },
  attendance: {
    hadir: { label: "Hadir", tone: "success", icon: RiCheckboxCircleLine },
    izin: { label: "Izin", tone: "warning", icon: RiMailSendLine },
    sakit: { label: "Sakit", tone: "info", icon: RiFirstAidKitLine },
    alpha: { label: "Alpha", tone: "danger", icon: RiCloseCircleLine },
  },
  krs: {
    draft: { label: "Draf", tone: "neutral", icon: RiDraftLine },
    submitted: { label: "Menunggu persetujuan", tone: "warning", icon: RiSendPlaneLine },
    approved: { label: "Disetujui", tone: "success", icon: RiShieldCheckLine },
    rejected: { label: "Perlu revisi", tone: "danger", icon: RiArrowGoBackLine },
  },
} as const satisfies Record<string, Record<string, StatusDef>>;

type StatusMap = typeof statusMap;

export type StatusBadgeProps = {
  [K in keyof StatusMap]: { kind: K; status: keyof StatusMap[K] };
}[keyof StatusMap] & { className?: string; hideIcon?: boolean };

export function StatusBadge({ kind, status, className, hideIcon }: StatusBadgeProps) {
  const def = (statusMap[kind] as Record<string, StatusDef>)[status as string];
  if (!def) return null;
  const Icon = def.icon;
  return <Pill tone={def.tone} className={className} icon={hideIcon ? undefined : Icon} label={def.label} />;
}

export function Pill({
  tone,
  label,
  icon: Icon,
  className,
}: {
  tone: BadgeTone;
  label: string;
  icon?: RemixiconComponentType;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        toneClass[tone],
        className,
      )}
    >
      {Icon && <Icon size={14} aria-hidden />}
      {label}
    </span>
  );
}

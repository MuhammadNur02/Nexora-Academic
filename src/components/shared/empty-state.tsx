import { type RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: RemixiconComponentType;
  title: string;
  description?: string;
  /** CTA hanya bila ada aksi nyata (Agent.md §0). */
  action?: ReactNode;
  className?: string;
  size?: "default" | "compact";
  /** Elemen judul; pakai "h1" bila EmptyState adalah isi utama halaman (404/error). */
  titleAs?: "p" | "h1" | "h2";
};

/** Ilustrasi kecil: kartu ikon bertumpuk, cincin putus-putus, kilau emas (dekoratif). */
function Illustration({ icon: Icon, compact }: { icon: RemixiconComponentType; compact: boolean }) {
  return (
    <div aria-hidden className={cn("relative", compact ? "size-20" : "size-32")}>
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,var(--brand-soft)_0%,transparent_70%)]" />
      <div className="absolute inset-[12%] animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-border-strong" />
      <span
        className={cn(
          "absolute rotate-45 rounded-[2px] bg-gold",
          compact ? "top-1 right-3 size-1.5" : "top-3 right-5 size-2.5",
        )}
      />
      <span
        className={cn(
          "absolute rounded-full bg-navy/25",
          compact ? "bottom-2 left-2 size-2" : "bottom-5 left-4 size-3",
        )}
      />
      <span
        className={cn(
          "absolute rounded-full bg-primary/30",
          compact ? "top-4 left-1 size-1" : "top-8 left-2 size-1.5",
        )}
      />
      <div
        className={cn(
          "absolute top-1/2 left-1/2 translate-x-[-30%] translate-y-[-58%] rotate-[10deg] rounded-2xl bg-gold-soft",
          compact ? "size-10" : "size-16",
        )}
      />
      <div
        className={cn(
          "absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 -rotate-[6deg] items-center justify-center rounded-2xl bg-surface text-brand shadow-elevated ring-1 ring-border",
          compact ? "size-11" : "size-[4.5rem]",
        )}
      >
        <Icon size={compact ? 22 : 32} />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  size = "default",
  titleAs: Title = "p",
}: EmptyStateProps) {
  const compact = size === "compact";
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 py-6" : "gap-4 py-12",
        className,
      )}
    >
      <Illustration icon={icon} compact={compact} />
      <div className="space-y-1">
        <Title className={cn("font-display font-semibold", compact ? "text-[15px]" : "text-lg")}>
          {title}
        </Title>
        {description && <p className="mx-auto max-w-xs text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

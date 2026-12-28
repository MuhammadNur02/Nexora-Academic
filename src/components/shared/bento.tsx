import { type RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import type { ReactNode } from "react";

import { SpotlightCard } from "@/components/reactbits/spotlight-card";

/** Bento Grid (pola ui8.net) — 12 kolom @lg, 6 @md, 1 @mobile (Skill.md §8.2). */
export function BentoGrid({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "grid auto-rows-[minmax(140px,auto)] grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

type BentoTileProps = {
  className?: string;
  children: ReactNode;
  title?: string;
  icon?: RemixiconComponentType;
  /** Aksi kecil di kanan judul (mis. link "Lihat semua"). */
  action?: ReactNode;
  /** Spotlight hover; matikan untuk tile berisi tabel/form. */
  spotlight?: boolean;
};

export function BentoTile({
  className,
  children,
  title,
  icon: Icon,
  action,
  spotlight = true,
}: BentoTileProps) {
  const body = (
    <>
      {(title || action) && (
        <div className="mb-[18px] flex items-center justify-between gap-3">
          {title && (
            <h2 className="flex items-center gap-2.5 font-display text-[16px] font-semibold">
              {Icon && (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon size={16} aria-hidden />
                </span>
              )}
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </>
  );

  if (spotlight) {
    return (
      <SpotlightCard className={cn("flex flex-col rounded-3xl p-5 lg:p-6", className)}>{body}</SpotlightCard>
    );
  }
  return (
    <section
      className={cn(
        "flex flex-col rounded-3xl border border-border bg-card p-5 shadow-card lg:p-6",
        className,
      )}
    >
      {body}
    </section>
  );
}

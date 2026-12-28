import type { RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import type { ReactNode } from "react";

type SectionCardProps = {
  title?: string;
  description?: ReactNode;
  icon?: RemixiconComponentType;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** id heading → dipakai sebagai aria-labelledby region */
  id?: string;
};

/** Kartu konten standar (radius 3xl, border, shadow-card) dengan heading opsional sebagai region. */
export function SectionCard({
  title,
  description,
  icon: Icon,
  action,
  children,
  className,
  id,
}: SectionCardProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("rounded-3xl border border-border bg-card p-5 shadow-card md:p-6", className)}
    >
      {title && (
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon size={20} aria-hidden />
              </span>
            )}
            <div>
              <h2 id={headingId} className="text-[17px] font-semibold">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

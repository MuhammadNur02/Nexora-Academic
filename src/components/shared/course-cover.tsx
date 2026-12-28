import { cn } from "cn";

import { Motif } from "./decor";

/**
 * Sampul kartu mata kuliah: hitam pekat (tanpa gradasi) + motif + kode besar,
 * dengan garis aksen warna mata kuliah (`accentClassName`, mis. `bg-course-2`).
 */
export function CourseCover({
  code,
  meta,
  accentClassName = "bg-gold",
  className,
}: {
  code: string;
  meta?: string;
  accentClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate flex h-24 items-end justify-between gap-3 overflow-hidden bg-ink px-6 pb-4 text-white",
        className,
      )}
    >
      <Motif className="-z-10 text-white/[0.07]" size={36} variant="cover" />
      <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-1", accentClassName)} />
      <span
        aria-hidden
        className={cn("absolute top-4 right-5 size-2 rotate-45 rounded-[2px]", accentClassName)}
      />
      <span className="font-mono text-[22px] leading-none font-semibold tracking-tight">{code}</span>
      {meta && (
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium ring-1 ring-white/15">
          {meta}
        </span>
      )}
    </div>
  );
}

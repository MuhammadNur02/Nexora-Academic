import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { formatNumber } from "@/lib/format";

const btn =
  "inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-[13px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-ring/20";

/** Navigasi halaman berbasis URL; `href(n)` membentuk tautan halaman ke-n. */
export function LogPagination({
  page,
  pageSize,
  total,
  href,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Halaman" className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-[13px] text-muted-foreground tabular-nums">
        {formatNumber(from)}–{formatNumber(to)} dari {formatNumber(total)}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} scroll={false} className={cn(btn, "hover:bg-accent")}>
            <RiArrowLeftSLine size={16} aria-hidden />
            Sebelumnya
          </Link>
        ) : (
          <span aria-disabled className={cn(btn, "text-muted-foreground opacity-60")}>
            <RiArrowLeftSLine size={16} aria-hidden />
            Sebelumnya
          </span>
        )}
        <span className="px-1 text-[13px] text-muted-foreground tabular-nums">
          {page}/{pages}
        </span>
        {page < pages ? (
          <Link href={href(page + 1)} scroll={false} className={cn(btn, "hover:bg-accent")}>
            Berikutnya
            <RiArrowRightSLine size={16} aria-hidden />
          </Link>
        ) : (
          <span aria-disabled className={cn(btn, "text-muted-foreground opacity-60")}>
            Berikutnya
            <RiArrowRightSLine size={16} aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

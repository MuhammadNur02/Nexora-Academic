import { cn } from "cn";
import Link from "next/link";

export type SegmentedLinkItem = { label: string; href: string; active: boolean; count?: number };

/**
 * Segmented control berbasis URL (filter via searchParams) — tampilan sama dengan <Tabs>,
 * tetapi tiap opsi adalah tautan sehingga bisa dibagikan & bekerja tanpa JavaScript.
 */
export function SegmentedLinks({ items, label }: { items: SegmentedLinkItem[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-xl bg-surface-muted p-1"
    >
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          scroll={false}
          className={cn(
            "flex h-9 shrink-0 items-center gap-2 rounded-lg px-4 text-[14px] whitespace-nowrap transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
            i.active
              ? "bg-surface font-semibold text-foreground shadow-card"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          {i.label}
          {i.count != null && (
            <span className="text-[12px] font-medium text-muted-foreground tabular-nums">{i.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}

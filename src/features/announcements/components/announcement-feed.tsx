import { RiBuilding2Line, RiMegaphoneLine, RiPushpin2Fill } from "@remixicon/react";
import { cn } from "cn";

import { EmptyState } from "@/components/shared/empty-state";
import { Markdown } from "@/components/shared/markdown";
import { formatDateTime } from "@/lib/format";

import type { AnnouncementItem } from "../queries";

const audienceLabel: Record<string, string> = {
  all: "Semua civitas",
  mahasiswa: "Mahasiswa",
  dosen: "Dosen",
};

/** Daftar pengumuman: ikon sumber (kampus = tinta, kelas = oranye lembut), pil Disematkan/Baru, isi markdown. */
export function AnnouncementFeed({ items, emptyTitle }: { items: AnnouncementItem[]; emptyTitle: string }) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-card shadow-card">
        <EmptyState icon={RiMegaphoneLine} title={emptyTitle} />
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {items.map((a) => {
        const Icon = a.isCampus ? RiBuilding2Line : RiMegaphoneLine;
        const source = a.isCampus
          ? "Kampus"
          : [a.courseCode, a.author].filter(Boolean).join(" · ") || a.source;
        return (
          <li key={a.id}>
            <article
              aria-labelledby={`ann-${a.id}`}
              className={cn(
                "flex gap-4 rounded-2xl border bg-card p-5 shadow-card md:p-6",
                a.pinned || a.isNew ? "border-gold/35" : "border-border",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "hidden size-10 shrink-0 items-center justify-center rounded-xl sm:flex",
                  a.isCampus ? "bg-ink text-gold" : "bg-brand-soft text-brand",
                )}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <header className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-muted-foreground">{source}</span>
                    {a.isCampus && (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-muted-foreground">
                        {audienceLabel[a.audience] ?? a.audience}
                      </span>
                    )}
                    {a.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-inverse px-2.5 py-1 text-[12px] font-medium text-inverse-foreground">
                        <RiPushpin2Fill size={12} aria-hidden />
                        Disematkan
                      </span>
                    )}
                    {a.isNew && (
                      <span className="rounded-full bg-gold px-2.5 py-1 text-[12px] font-medium text-ink">
                        Baru
                      </span>
                    )}
                    <time
                      dateTime={a.publishedAt}
                      className="ml-auto text-[12px] text-muted-foreground tabular"
                    >
                      {formatDateTime(a.publishedAt)}
                    </time>
                  </div>
                  <h2 id={`ann-${a.id}`} className="font-sans text-[16px] leading-snug font-semibold">
                    {a.title}
                  </h2>
                </header>
                <div className="text-[14px] text-muted-foreground [&_strong]:text-foreground">
                  <Markdown>{a.body}</Markdown>
                </div>
                {!a.isCampus && a.source && <p className="text-[12px] text-subtle-foreground">{a.source}</p>}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

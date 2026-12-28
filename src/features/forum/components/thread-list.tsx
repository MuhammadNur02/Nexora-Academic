import { RiCheckboxCircleFill, RiPushpinFill, RiQuestionAnswerLine } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Pill } from "@/components/shared/status-badge";
import { SegmentedLinks } from "@/components/shared/segmented-links";
import { UserAvatar } from "@/components/shared/user-avatar";
import { formatDateTime } from "@/lib/format";

import type { ThreadItem } from "../queries";
import { type ForumFilter, filterThreads, forumFilters } from "../rules";
import { NewThreadForm } from "./new-thread-form";

/** Daftar topik forum kelas + filter + tombol diskusi baru. */
export function ForumThreadList({
  classId,
  basePath,
  threads,
  filter,
}: {
  classId: string;
  basePath: string;
  threads: ThreadItem[];
  filter: ForumFilter;
}) {
  const shown = filterThreads(threads, filter);
  const counts: Record<ForumFilter, number> = {
    semua: threads.length,
    "belum-terjawab": filterThreads(threads, "belum-terjawab").length,
    terjawab: filterThreads(threads, "terjawab").length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks
          label="Saring diskusi"
          items={forumFilters.map((f) => ({
            label: f.label,
            href: f.value === "semua" ? basePath : `${basePath}?status=${f.value}`,
            active: filter === f.value,
            count: counts[f.value],
          }))}
        />
        <NewThreadForm classId={classId} basePath={basePath} />
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiQuestionAnswerLine}
            title={threads.length ? "Tidak ada diskusi pada filter ini" : "Belum ada diskusi"}
            description={threads.length ? undefined : "Ajukan pertanyaan atau mulai topik untuk kelas ini."}
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((t) => {
            const lecturer = t.author.role === "dosen";
            return (
              <li key={t.id}>
                <Link
                  href={`${basePath}/${t.id}`}
                  className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-card transition-[box-shadow,translate] outline-none hover:-translate-y-0.5 hover:shadow-elevated focus-visible:ring-4 focus-visible:ring-ring/20"
                >
                  <UserAvatar
                    name={t.author.name}
                    src={t.author.avatarUrl}
                    className="size-10"
                    fallbackClassName={cn(lecturer && "bg-ink text-gold")}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="text-[16px] font-semibold group-hover:text-brand">{t.title}</p>
                      {t.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-inverse px-2.5 py-1 text-[12px] font-medium text-inverse-foreground">
                          <RiPushpinFill size={12} aria-hidden />
                          Disematkan
                        </span>
                      )}
                      {t.hasAnswer ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-medium text-success">
                          <RiCheckboxCircleFill size={12} aria-hidden />
                          Terjawab
                        </span>
                      ) : (
                        !lecturer && (
                          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-medium text-brand">
                            Belum terjawab
                          </span>
                        )
                      )}
                      {t.meetingNumber && <Pill tone="neutral" label={`Pertemuan ${t.meetingNumber}`} />}
                    </div>
                    <p className="line-clamp-1 text-[14px] text-muted-foreground">{t.body}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {t.author.name}
                      {lecturer && " · Dosen"} · aktivitas {formatDateTime(t.lastActivityAt)}
                    </p>
                  </div>
                  <p className="flex shrink-0 flex-col items-end py-1 text-right">
                    <span className="text-[24px] leading-none font-semibold tabular">{t.replyCount}</span>
                    <span className="text-[12px] text-muted-foreground">balasan</span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

"use client";

import { cn } from "cn";
import { RiCheckDoubleLine, RiNotification3Line } from "@remixicon/react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useMarkNotificationsRead, useNotificationFeed } from "../queries";
import { NotificationRow } from "./notification-bell";

/** FR-NTF-01/03 — daftar lengkap, filter belum dibaca, tandai dibaca satuan & semua. */
export function NotificationCenter({ userId }: { userId: string }) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const feed = useNotificationFeed(userId, unreadOnly);
  const markRead = useMarkNotificationsRead(userId);
  const items = feed.data?.pages.flat() ?? [];
  const hasUnread = items.some((n) => n.read_at === null);

  function read(ids: string[] | "all") {
    markRead.mutate(ids, {
      onError: () => toast.error("Gagal menandai notifikasi"),
      onSuccess: () => {
        if (ids === "all") toast.success("Semua notifikasi ditandai dibaca");
      },
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Filter (bukan tab panel): tombol toggle dengan aria-pressed */}
        <div
          role="group"
          aria-label="Filter notifikasi"
          className="flex w-fit gap-1 rounded-full bg-surface-muted p-1"
        >
          {(
            [
              [false, "Semua"],
              [true, "Belum dibaca"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={unreadOnly === value}
              onClick={() => setUnreadOnly(value)}
              className={cn(
                "flex h-9 items-center rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                unreadOnly === value
                  ? "bg-surface text-foreground shadow-card dark:bg-surface-elevated"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {hasUnread && (
          <Button variant="ghost" onClick={() => read("all")} disabled={markRead.isPending}>
            <RiCheckDoubleLine aria-hidden />
            Tandai semua dibaca
          </Button>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-card p-2 shadow-card">
        {feed.isPending ? (
          <div className="space-y-2 p-2" aria-label="Memuat notifikasi">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : feed.isError ? (
          <div className="p-8 text-center text-[14px] text-muted-foreground" role="alert">
            Gagal memuat notifikasi.{" "}
            <button
              type="button"
              onClick={() => void feed.refetch()}
              className="font-medium text-brand underline"
            >
              Coba lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={RiNotification3Line}
            title={unreadOnly ? "Tidak ada notifikasi belum dibaca" : "Belum ada notifikasi"}
            description="Info tugas, nilai, absensi, dan KRS akan muncul di sini."
          />
        ) : (
          <ul className="space-y-1">
            {items.map((n) => (
              <li key={n.id}>
                <NotificationRow item={n} onRead={() => n.read_at === null && read([n.id])} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {feed.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            onClick={() => void feed.fetchNextPage()}
            loading={feed.isFetchingNextPage}
          >
            Muat lebih banyak
          </Button>
        </div>
      )}
    </div>
  );
}

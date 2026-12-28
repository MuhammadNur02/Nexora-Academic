"use client";

import { RiCheckDoubleLine, RiNotification3Fill, RiNotification3Line } from "@remixicon/react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { AnimatedRemixIcon } from "@/components/icons/animated-remix-icon";
import { AnimatedList } from "@/components/reactbits/animated-list";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { isReadyPath } from "@/config/nav";
import { formatDateTime } from "@/lib/format";
import { spring } from "@/lib/motion";
import { markdownToPlain } from "@/lib/text";

import { useMarkNotificationsRead, useNotifications, type NotificationItem } from "../queries";

export function NotificationBell({ userId, className }: { userId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const { data, isPending, isError, refetch } = useNotifications(userId);
  const markRead = useMarkNotificationsRead(userId);
  const unread = data?.filter((n) => n.read_at === null).length ?? 0;

  function read(ids: string[] | "all") {
    markRead.mutate(ids, { onError: () => toast.error("Gagal menandai notifikasi") });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("group relative", className)}
          aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
        >
          <AnimatedRemixIcon
            icon={RiNotification3Line}
            activeIcon={RiNotification3Fill}
            active={open}
            animation="wiggle"
            triggerOnGroupHover
          />
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={spring.bouncy}
                aria-hidden
                className="absolute top-2 right-2 size-2.5 rounded-full bg-gold ring-2 ring-surface md:ring-topbar"
              />
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(92vw,380px)] overflow-hidden rounded-3xl glass p-0 shadow-elevated"
      >
        <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3">
          <div>
            <h2 className="text-[17px] font-semibold">Notifikasi</h2>
            <p className="text-[12px] text-muted-foreground">
              {unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}
            </p>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={() => read("all")} disabled={markRead.isPending}>
              <RiCheckDoubleLine aria-hidden />
              Tandai semua
            </Button>
          )}
        </div>

        {/* Batas tinggi dipasang di viewport ScrollArea (max-h di root tidak membatasi viewport
            yang h-full, sehingga daftar meluber keluar popover). Ikut sisa tinggi layar: 164px =
            kepala + kaki popover + jarak tepi. */}
        <ScrollArea className="[&_[data-slot=scroll-area-viewport]]:max-h-[min(420px,calc(var(--radix-popover-content-available-height,100vh)-164px))]">
          <div className="px-2 pb-2">
            {isPending ? (
              <div className="space-y-2 p-2" aria-label="Memuat notifikasi">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-16 rounded-2xl" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-6 text-center text-[13px] text-muted-foreground">
                Gagal memuat notifikasi.{" "}
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="font-medium text-brand underline"
                >
                  Coba lagi
                </button>
              </div>
            ) : data.length === 0 ? (
              <EmptyState
                size="compact"
                icon={RiNotification3Line}
                title="Belum ada notifikasi"
                description="Info tugas, nilai, dan KRS akan muncul di sini."
              />
            ) : (
              <AnimatedList className="gap-1" stagger={0.03}>
                {data.map((n) => (
                  <NotificationRow
                    key={n.id}
                    item={n}
                    onRead={() => {
                      if (n.read_at === null) read([n.id]);
                      if (n.link && isReadyPath(n.link)) setOpen(false);
                    }}
                  />
                ))}
              </AnimatedList>
            )}
          </div>
        </ScrollArea>
        <div className="border-t border-border p-2">
          <Link
            href="/notifikasi"
            onClick={() => setOpen(false)}
            className="flex h-10 items-center justify-center rounded-2xl text-[14px] font-medium text-brand transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20"
          >
            Lihat semua notifikasi
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function NotificationRow({ item, onRead }: { item: NotificationItem; onRead: () => void }) {
  const unread = item.read_at === null;
  const className = cn(
    "flex w-full gap-3 rounded-2xl p-3 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/20",
    unread && "bg-brand-soft/60",
  );
  const content = (
    <>
      <span
        aria-hidden
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", unread ? "bg-gold" : "bg-transparent")}
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[14px] leading-snug", unread ? "font-semibold" : "font-medium")}>
          {item.title}
        </span>
        {item.body && (
          <span className="mt-0.5 line-clamp-2 block text-[13px] text-muted-foreground">
            {markdownToPlain(item.body)}
          </span>
        )}
        <time dateTime={item.created_at} className="mt-1 block text-[11px] text-subtle-foreground">
          {formatDateTime(item.created_at)}
        </time>
      </span>
      {unread && <span className="sr-only">(belum dibaca)</span>}
    </>
  );

  // Tautan hanya bila halaman tujuan sudah dibangun (aturan no-dead-link)
  if (item.link && isReadyPath(item.link)) {
    return (
      <Link href={item.link} onClick={onRead} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onRead} className={className}>
      {content}
    </button>
  );
}

"use client";

import { RiBookOpenLine, RiSearchLine, RiTaskLine } from "@remixicon/react";
import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

import { headerIconButton } from "@/components/layout/header-styles";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { visibleNav, type UserRole } from "@/config/nav";

import { getCommandDataAction, type CommandData, type CommandEntry } from "../actions";

/** Palet perintah ⌘K / Ctrl+K: navigasi per peran + kelas & tugas nyata milik pengguna (T3.6.5). */
export function CommandPalette({ role }: { role: UserRole }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<CommandData | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, startLoading] = useTransition();
  const nav = visibleNav(role);

  const load = useCallback(() => {
    startLoading(async () => {
      setFailed(false);
      const r = await getCommandDataAction({});
      if (r.ok) setData(r.data);
      else setFailed(true);
    });
  }, []);

  const show = useCallback(() => {
    setOpen(true);
    if (!data && !loading) load();
  }, [data, loading, load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const entries = (items: CommandEntry[], icon: typeof RiBookOpenLine) =>
    items.map((it) => {
      const Icon = icon;
      return (
        <CommandItem key={it.id} value={`${it.label} ${it.hint} ${it.id}`} onSelect={() => go(it.href)}>
          <Icon aria-hidden />
          <span className="truncate">{it.label}</span>
          <span className="ml-auto truncate text-[12px] text-muted-foreground">{it.hint}</span>
        </CommandItem>
      );
    });

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="hidden h-[42px] w-[260px] items-center gap-2.5 rounded-full border border-white/[0.12] bg-white/[0.07] px-3.5 text-left text-[14px] text-white/50 transition-colors outline-none hover:border-white/25 hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-gold/30 md:flex xl:w-[340px]"
        aria-keyshortcuts="Control+K Meta+K"
      >
        <RiSearchLine size={16} aria-hidden />
        <span className="flex-1 truncate">
          Cari<span aria-hidden> kelas, tugas, halaman…</span>
        </span>
        <kbd className="rounded-[4px] border border-white/[0.12] bg-white/[0.06] px-[7px] py-[3px] font-mono text-[11px] font-medium text-white/60">
          Ctrl K
        </kbd>
      </button>
      <Button
        variant="ghost"
        size="icon"
        onClick={show}
        className={cn(headerIconButton, "md:hidden")}
        aria-label="Cari"
      >
        <RiSearchLine aria-hidden />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Cari"
        description="Cari halaman, kelas, atau tugas"
      >
        <Command>
          <CommandInput
            placeholder="Cari halaman, kelas, atau tugas…"
            aria-label="Cari halaman, kelas, atau tugas"
          />
          <CommandList>
            <CommandEmpty>{loading ? "Memuat…" : "Tidak ada hasil."}</CommandEmpty>
            <CommandGroup heading="Halaman">
              {nav.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem key={item.href} value={`halaman ${item.label}`} onSelect={() => go(item.href)}>
                    <Icon aria-hidden />
                    {item.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {data && data.classes.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Kelas">{entries(data.classes, RiBookOpenLine)}</CommandGroup>
              </>
            )}
            {data && data.assignments.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Tugas">{entries(data.assignments, RiTaskLine)}</CommandGroup>
              </>
            )}
            {failed && <p className="px-3 py-2 text-[12px] text-destructive">Gagal memuat kelas & tugas.</p>}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

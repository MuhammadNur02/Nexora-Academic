"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";

import { updateNotificationPrefsAction } from "../actions";
import { CATEGORY_INFO, type NotificationCategory } from "../notification-categories";

/** Saklar per kategori; disimpan langsung saat diubah (optimistik, dibatalkan bila gagal). */
export function NotificationPrefs({
  categories,
  disabled: initial,
}: {
  categories: NotificationCategory[];
  disabled: string[];
}) {
  const [pending, startTransition] = useTransition();
  const [disabled, setDisabled] = useOptimistic(initial);

  function toggle(cat: NotificationCategory, on: boolean) {
    const next = on ? disabled.filter((d) => d !== cat) : [...disabled, cat];
    startTransition(async () => {
      setDisabled(next);
      const r = await updateNotificationPrefsAction({ disabled: next });
      if (!r.ok) toast.error(r.error);
      else
        toast.success(
          on
            ? `Notifikasi ${CATEGORY_INFO[cat].label} dinyalakan`
            : `Notifikasi ${CATEGORY_INFO[cat].label} dimatikan`,
        );
    });
  }

  if (categories.length === 0) {
    return <p className="text-[13px] text-muted-foreground">Peran ini tidak menerima notifikasi otomatis.</p>;
  }

  return (
    <ul className="divide-y divide-border" aria-busy={pending || undefined}>
      {categories.map((cat) => {
        const on = !disabled.includes(cat);
        const id = `notif-${cat}`;
        return (
          <li key={cat} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <label htmlFor={id} className="min-w-0 cursor-pointer">
              <span className="block text-[14px] font-medium">{CATEGORY_INFO[cat].label}</span>
              <span className="block text-[12px] text-muted-foreground">{CATEGORY_INFO[cat].hint}</span>
            </label>
            <Switch id={id} checked={on} onCheckedChange={(v) => toggle(cat, v)} />
          </li>
        );
      })}
    </ul>
  );
}

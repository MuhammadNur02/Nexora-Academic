"use client";

import { RiComputerLine, RiMoonClearLine, RiSunLine, type RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUiStore } from "@/stores/ui-store";

const THEMES: { value: "light" | "dark" | "system"; label: string; icon: RemixiconComponentType }[] = [
  { value: "light", label: "Terang", icon: RiSunLine },
  { value: "dark", label: "Gelap", icon: RiMoonClearLine },
  { value: "system", label: "Ikuti sistem", icon: RiComputerLine },
];

const subscribe = () => () => {};

/** T4.7.4 — tema (next-themes, localStorage) & "Kurangi animasi" (zustand persist). Per perangkat. */
export function PreferencesPanel() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const reduceMotion = useUiStore((s) => s.reduceMotion);
  const setReduceMotion = useUiStore((s) => s.setReduceMotion);
  const current = mounted ? (theme ?? "system") : null;

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-[14px] font-medium">Tema tampilan</legend>
        <div role="radiogroup" aria-label="Tema tampilan" className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => {
            const active = current === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(t.value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border p-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/20",
                  active
                    ? "border-primary bg-brand-soft text-brand"
                    : "border-border bg-card text-muted-foreground hover:bg-accent",
                )}
              >
                <t.icon size={22} aria-hidden />
                {t.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="reduce-motion" className="text-[14px]">
            Kurangi animasi
          </Label>
          <p id="reduce-motion-desc" className="text-[13px] text-muted-foreground">
            Matikan efek gerak & transisi. Otomatis aktif bila perangkat Anda meminta gerak minimal.
          </p>
        </div>
        <Switch
          id="reduce-motion"
          aria-describedby="reduce-motion-desc"
          checked={mounted && reduceMotion}
          onCheckedChange={setReduceMotion}
        />
      </div>
      <p className="text-[12px] text-subtle-foreground">Preferensi disimpan di perangkat ini.</p>
    </div>
  );
}

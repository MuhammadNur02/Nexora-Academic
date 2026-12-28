"use client";

import { RiGraduationCapLine, RiPresentationLine, type RemixiconComponentType } from "@remixicon/react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { roleLabel, type UserRole } from "@/config/nav";
import { spring } from "@/lib/motion";

import { switchRoleAction } from "../actions";

const OPTIONS: {
  role: Extract<UserRole, "mahasiswa" | "dosen">;
  label: string;
  icon: RemixiconComponentType;
}[] = [
  { role: "mahasiswa", label: "Mahasiswa", icon: RiGraduationCapLine },
  { role: "dosen", label: "Dosen", icon: RiPresentationLine },
];

/**
 * Pill Role Switcher (mode demo). Berganti sesi ke akun demo peran tujuan lewat Server Action.
 * Hanya dirender bila NEXT_PUBLIC_DEMO_MODE=true (dicek oleh pemanggil & ulang di server).
 */
export function RoleSwitcher({ currentRole, className }: { currentRole: UserRole; className?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<UserRole | null>(null);
  const shown = target ?? currentRole;

  function switchTo(role: UserRole) {
    if (role === currentRole || pending) return;
    setTarget(role);
    startTransition(async () => {
      const res = await switchRoleAction({ role });
      if (!res.ok) {
        setTarget(null);
        toast.error(res.error);
        return;
      }
      queryClient.clear();
      toast.success(`Masuk sebagai ${roleLabel[role]} (demo)`);
      router.replace(res.data.redirectTo);
      router.refresh();
    });
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="hidden h-[22px] items-center rounded-full bg-gold px-2 text-[11px] font-bold tracking-[0.08em] text-ink uppercase md:inline-flex">
        Demo
      </span>
      <div
        role="radiogroup"
        aria-label="Ganti peran (mode demo)"
        aria-busy={pending || undefined}
        className="relative flex items-center gap-0.5 rounded-full border border-ink/[0.07] bg-ink/5 p-[3px] md:border-transparent md:bg-white/[0.07] dark:border-white/[0.07] dark:bg-white/5 dark:md:border-transparent"
      >
        {OPTIONS.map(({ role, label, icon: Icon }) => {
          const active = shown === role;
          return (
            <button
              key={role}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={pending}
              onClick={() => switchTo(role)}
              className={cn(
                "relative z-10 inline-flex h-[34px] w-9 items-center justify-center gap-1.5 rounded-full text-[13px] transition-colors md:w-auto md:px-3",
                "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait",
                active
                  ? "font-semibold text-inverse-foreground md:text-ink"
                  : "font-medium text-foreground/55 hover:text-foreground md:text-white/60 md:hover:text-white",
              )}
            >
              {active && (
                <motion.span
                  layoutId="role-switcher-indicator"
                  transition={spring.smooth}
                  className="absolute inset-0 -z-10 rounded-full bg-inverse shadow-sm md:bg-white"
                />
              )}
              <motion.span
                className="inline-flex"
                animate={pending && target === role ? { rotate: 360 } : { rotate: 0 }}
                transition={
                  pending && target === role
                    ? { repeat: Infinity, duration: 0.9, ease: "linear" }
                    : spring.snappy
                }
              >
                <Icon size={16} aria-hidden />
              </motion.span>
              <span className="hidden md:inline">{label}</span>
              <span className="sr-only md:hidden">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
